"""K-Means Clustering, Elbow/Silhouette Selection, and 2D PCA Projection."""

from __future__ import annotations

import pickle
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

CLUSTER_FEATURES: List[str] = [
    "distance",
    "hour",
    "taxi_out",
    "weather",
    "congestion",
    "prior_delay",
]

PROFILE_FEATURE_KEYS: List[Tuple[str, str]] = [
    ("distance", "Distance (mi)"),
    ("hour", "Hour of Day"),
    ("taxi", "Taxi-Out (min)"),
    ("weather", "Weather (0-10)"),
    ("cong", "Congestion"),
    ("prior", "Prior Delay (min)"),
    ("delay", "Dep Delay (min)"),
    ("major", "Major Delay %"),
]


def _assign_cluster_label(row: Dict[str, float], all_means: Dict[str, List[float]]) -> str:
    """Derive a concise operational regime label from cluster profile characteristics."""
    max_weather = max(all_means["weather"])
    max_prior = max(all_means["prior"])
    max_cong = max(all_means["cong"])
    max_dist = max(all_means["distance"])

    if row["weather"] >= max_weather * 0.92 and row["weather"] > 4.0:
        return "Severe Weather Impact"
    if row["prior"] >= max_prior * 0.90 and row["prior"] > 20.0:
        return "Cascading Delay Operations"
    if row["cong"] >= max_cong * 0.92 and row["taxi"] > 20.0:
        return "Peak Hub Congestion"
    if row["distance"] >= max_dist * 0.92 and row["distance"] > 1200:
        return "Long-Haul Operations"
    if row["hour"] < 11.5:
        return "Morning / Low-Stress Ops"
    if row["delay"] < 10.0:
        return "Nominal Operations"
    return "Standard Mixed Operations"


def run_clustering(
    df: pd.DataFrame,
    k_override: Optional[int] = None,
    seed: int = 42,
    model_path: Optional[Path] = None,
) -> Tuple[pd.DataFrame, Dict[str, Any], Dict[str, Any]]:
    """
    Standardize clustering features, evaluate k=2..8, fit final KMeans,
    remap cluster IDs by descending cluster size, and compute profiles + PCA.

    Returns:
      - df_clustered: copy of df with 'cluster' column (0 = largest cluster)
      - clustering_payload: dict with metrics, elbow/silhouette curve, profiles, heatmap, pca_points
      - model_bundle: dict with scaler, kmeans, remap_arr for live inference
    """
    X = df[CLUSTER_FEATURES].to_numpy(dtype=np.float64)
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # Subsample up to 12,000 rows for silhouette evaluation
    rng = np.random.default_rng(seed)
    n_rows = len(df)
    sub_n = min(12_000, n_rows)
    sub_idx = rng.choice(n_rows, size=sub_n, replace=False) if n_rows > sub_n else np.arange(n_rows)
    X_sub = X_scaled[sub_idx]

    eval_curve: List[Dict[str, Any]] = []
    best_k = 2
    best_sil = -1.0

    for k in range(2, 9):
        km_eval = KMeans(n_clusters=k, n_init=5, random_state=seed)
        km_eval.fit(X_scaled)
        sub_labels = km_eval.predict(X_sub)
        sil = float(silhouette_score(X_sub, sub_labels))
        inertia = float(km_eval.inertia_)
        eval_curve.append(
            {
                "k": int(k),
                "inertia": round(inertia, 2),
                "inertia_millions": round(inertia / 1_000_000.0, 4),
                "silhouette": round(sil, 4),
            }
        )
        if sil > best_sil:
            best_sil = sil
            best_k = k

    if k_override is not None and 2 <= int(k_override) <= 8:
        chosen_k = int(k_override)
        k_mode = "manual"
    else:
        chosen_k = best_k
        k_mode = "auto"

    chosen_sil = next(item["silhouette"] for item in eval_curve if item["k"] == chosen_k)

    # Fit final KMeans(K, n_init=10, random_state=42)
    final_km = KMeans(n_clusters=chosen_k, n_init=10, random_state=seed)
    raw_labels = final_km.fit_predict(X_scaled)

    # Remap cluster IDs in descending order of cluster size (Cluster 0 = largest)
    counts = np.bincount(raw_labels, minlength=chosen_k)
    order = np.argsort(-counts, kind="stable")
    remap = np.empty(chosen_k, dtype=int)
    for new_id, old_id in enumerate(order):
        remap[old_id] = new_id
    labels = remap[raw_labels]

    df_out = df.copy()
    df_out["cluster"] = labels.astype(int)

    # Build full cluster profiles
    raw_profiles: List[Dict[str, Any]] = []
    for cid in range(chosen_k):
        sub = df_out[df_out["cluster"] == cid]
        n_c = len(sub)
        raw_profiles.append(
            {
                "cluster": int(cid),
                "n": int(n_c),
                "pct": round(float(n_c / n_rows * 100.0), 2),
                "distance": round(float(sub["distance"].mean()), 1),
                "hour": round(float(sub["hour"].mean()), 2),
                "taxi": round(float(sub["taxi_out"].mean()), 2),
                "weather": round(float(sub["weather"].mean()), 2),
                "cong": round(float(sub["congestion"].mean()), 2),
                "prior": round(float(sub["prior_delay"].mean()), 2),
                "delay": round(float(sub["dep_delay"].mean()), 2),
                "major": round(float((sub["dep_delay"] > 60).mean() * 100.0), 2),
                "minor": round(float(((sub["dep_delay"] > 14) & (sub["dep_delay"] <= 60)).mean() * 100.0), 2),
                "ontime": round(float((sub["dep_delay"] <= 14).mean() * 100.0), 2),
                "cancel": round(float(sub["cancelled"].mean() * 100.0), 2),
            }
        )

    all_means = {
        key: [p[key] for p in raw_profiles]
        for key, _ in PROFILE_FEATURE_KEYS
    }
    for p in raw_profiles:
        p["label"] = _assign_cluster_label(p, all_means)

    # Normalized [0, 1] feature matrix for interactive Cluster Feature Heatmap
    heatmap_rows: List[Dict[str, Any]] = []
    for key, display_name in PROFILE_FEATURE_KEYS:
        vals = [p[key] for p in raw_profiles]
        vmin, vmax = min(vals), max(vals)
        span = vmax - vmin
        cells = []
        for p in raw_profiles:
            norm = (p[key] - vmin) / span if span > 1e-9 else 0.5
            cells.append(
                {
                    "cluster": p["cluster"],
                    "raw": p[key],
                    "norm": round(float(norm), 4),
                }
            )
        heatmap_rows.append(
            {
                "feature": key,
                "label": display_name,
                "cells": cells,
            }
        )

    # 2D PCA projection on a stratified sample of 2,000 flights
    pca = PCA(n_components=2, random_state=seed)
    pca.fit(X_scaled)
    pca_var = [round(float(v * 100.0), 2) for v in pca.explained_variance_ratio_]

    sample_target = min(2_000, n_rows)
    sample_indices: List[int] = []
    for cid in range(chosen_k):
        cid_idx = np.flatnonzero(labels == cid)
        take = max(1, int(round(sample_target * (len(cid_idx) / n_rows))))
        take = min(take, len(cid_idx))
        chosen_idx = rng.choice(cid_idx, size=take, replace=False)
        sample_indices.append(chosen_idx)
    strat_idx = np.concatenate(sample_indices)
    if len(strat_idx) > sample_target:
        strat_idx = rng.choice(strat_idx, size=sample_target, replace=False)

    coords = pca.transform(X_scaled[strat_idx])
    pca_points: List[Dict[str, Any]] = []
    for pos, row_i in enumerate(strat_idx):
        row = df_out.iloc[int(row_i)]
        pca_points.append(
            {
                "x": round(float(coords[pos, 0]), 3),
                "y": round(float(coords[pos, 1]), 3),
                "cluster": int(row["cluster"]),
                "carrier": str(row["carrier"]),
                "hub": bool(row["hub"]),
                "weather": float(row["weather"]),
                "congestion": float(row["congestion"]),
                "prior_delay": float(row["prior_delay"]),
                "dep_delay": float(row["dep_delay"]),
            }
        )

    model_bundle = {
        "scaler": scaler,
        "kmeans": final_km,
        "remap": remap,
        "k": chosen_k,
        "features": CLUSTER_FEATURES,
        "profiles": raw_profiles,
    }
    if model_path is not None:
        model_path.parent.mkdir(parents=True, exist_ok=True)
        with open(model_path, "wb") as f:
            pickle.dump(model_bundle, f)

    clustering_payload = {
        "k": int(chosen_k),
        "k_mode": k_mode,
        "optimal_k": int(best_k),
        "silhouette": float(chosen_sil),
        "optimal_silhouette": float(round(best_sil, 4)),
        "eval_curve": eval_curve,
        "profiles": raw_profiles,
        "heatmap": heatmap_rows,
        "pca_variance_pct": pca_var,
        "pca_points": pca_points,
    }
    return df_out, clustering_payload, model_bundle


def predict_single_cluster(
    flight: Dict[str, Any],
    model_bundle: Dict[str, Any],
) -> int:
    """Scale a single flight's numeric features and predict its remapped K-Means cluster."""
    vec = np.array([[float(flight[f]) for f in model_bundle["features"]]], dtype=np.float64)
    vec_scaled = model_bundle["scaler"].transform(vec)
    raw_c = int(model_bundle["kmeans"].predict(vec_scaled)[0])
    return int(model_bundle["remap"][raw_c])
