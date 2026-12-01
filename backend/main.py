"""FastAPI Backend for Aviation K-Means + Association Rule Mining Prototype."""

from __future__ import annotations

import csv
import io
import json
import pickle
import platform
import sys
import time
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
import sklearn
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, Response
from pydantic import BaseModel, Field

from db.database import ExperimentDB
from engine.apriori_engine import (
    discretize_single_flight,
    match_cluster_rules,
    run_apriori_pipeline,
)
from engine.clustering import predict_single_cluster, run_clustering
from engine.report_generator import generate_html_report
from engine.simulator import (
    generate_flights,
    summarize_dataset,
    validate_uploaded_csv,
)

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DB_PATH = BASE_DIR / "db" / "experiments.db"
SIM_CSV_PATH = DATA_DIR / "sim_flights.csv"
UPLOAD_CSV_PATH = DATA_DIR / "uploaded_flights.csv"
RESULTS_JSON_PATH = DATA_DIR / "results.json"
MODEL_PKL_PATH = DATA_DIR / "cluster_model.pkl"

DATA_DIR.mkdir(parents=True, exist_ok=True)
db = ExperimentDB(DB_PATH)


class AppState:
    active_df: Optional[pd.DataFrame] = None
    active_source: str = "synthetic"
    latest_results: Optional[Dict[str, Any]] = None
    model_bundle: Optional[Dict[str, Any]] = None


state = AppState()


class PipelineRunRequest(BaseModel):
    n_rows: int = Field(default=100_000, ge=1_000, le=300_000)
    seed: int = Field(default=42, ge=0, le=999_999)
    k_override: Optional[int] = Field(default=None, ge=2, le=8)
    min_sup: float = Field(default=0.01, gt=0.0005, le=0.5)
    min_conf: float = Field(default=0.30, gt=0.01, le=1.0)
    min_lift: float = Field(default=2.0, ge=1.0, le=50.0)
    max_len: int = Field(default=4, ge=2, le=6)
    use_uploaded: bool = Field(default=False)


class PredictFlightRequest(BaseModel):
    carrier: str = Field(default="AL1")
    hub: bool = Field(default=True)
    month: int = Field(default=7, ge=1, le=12)
    dow: int = Field(default=4, ge=0, le=6)
    hour: float = Field(default=18, ge=0, le=23)
    distance: float = Field(default=1250, ge=50, le=10000)
    weather: float = Field(default=7.2, ge=0.0, le=10.0)
    congestion: float = Field(default=2.4, ge=0.2, le=3.5)
    prior_delay: float = Field(default=35.0, ge=0.0, le=180.0)
    taxi_out: float = Field(default=32.0, ge=3.0, le=70.0)


def execute_pipeline(req: PipelineRunRequest) -> Dict[str, Any]:
    """Run Simulation/Upload -> K-Means -> Global Apriori -> Cluster-wise Apriori."""
    t_start = time.perf_counter()

    if req.use_uploaded and UPLOAD_CSV_PATH.exists():
        df = pd.read_csv(UPLOAD_CSV_PATH)
        source = "uploaded_csv"
    elif req.use_uploaded and state.active_df is not None and state.active_source == "uploaded_csv":
        df = state.active_df.copy()
        source = "uploaded_csv"
    else:
        df = generate_flights(n_rows=req.n_rows, seed=req.seed)
        source = "synthetic"

    dataset_summary = summarize_dataset(df)

    # K-Means Clustering + PCA
    df_clustered, clustering_payload, model_bundle = run_clustering(
        df=df,
        k_override=req.k_override,
        seed=req.seed,
        model_path=MODEL_PKL_PATH,
    )

    # Save clustered dataset to sim_flights.csv
    df_clustered.to_csv(SIM_CSV_PATH, index=False)

    # Apriori (Global + Cluster-wise)
    apriori_payload = run_apriori_pipeline(
        df_clustered=df_clustered,
        k=clustering_payload["k"],
        min_sup=req.min_sup,
        min_conf=req.min_conf,
        min_lift=req.min_lift,
        max_len=req.max_len,
    )

    total_runtime = round(time.perf_counter() - t_start, 4)
    run_id = f"run_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
    timestamp = datetime.now(timezone.utc).isoformat()

    results: Dict[str, Any] = {
        "meta": {
            "run_id": run_id,
            "timestamp": timestamp,
            "source": source,
            "seed": int(req.seed),
            "total_runtime_s": total_runtime,
        },
        "dataset": dataset_summary,
        "clustering": clustering_payload,
        "apriori": apriori_payload,
    }

    with open(RESULTS_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(results, f)

    db.save_run(results)

    state.active_df = df_clustered
    state.active_source = source
    state.latest_results = results
    state.model_bundle = model_bundle
    return results


def _load_persisted_state() -> None:
    """Auto-load pre-computed results.json, sim_flights.csv, and model bundle on startup."""
    if RESULTS_JSON_PATH.exists():
        try:
            with open(RESULTS_JSON_PATH, "r", encoding="utf-8") as f:
                state.latest_results = json.load(f)
            state.active_source = state.latest_results.get("meta", {}).get("source", "synthetic")
        except Exception:
            state.latest_results = None

    if MODEL_PKL_PATH.exists():
        try:
            with open(MODEL_PKL_PATH, "rb") as f:
                state.model_bundle = pickle.load(f)
        except Exception:
            state.model_bundle = None

    if SIM_CSV_PATH.exists():
        try:
            state.active_df = pd.read_csv(SIM_CSV_PATH)
        except Exception:
            state.active_df = None


@asynccontextmanager
async def lifespan(_app: FastAPI):
    _load_persisted_state()
    if state.latest_results is None:
        execute_pipeline(PipelineRunRequest(n_rows=100_000, seed=42))
    yield


app = FastAPI(
    title="Aviation K-Means & Association Rule Mining API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/status")
def get_status() -> Dict[str, Any]:
    """Return environment versions, dataset load status, and last run summary."""
    last_summary = None
    if state.latest_results:
        r = state.latest_results
        last_summary = {
            "run_id": r["meta"]["run_id"],
            "timestamp": r["meta"]["timestamp"],
            "source": r["meta"]["source"],
            "n_rows": r["dataset"]["n_rows"],
            "k": r["clustering"]["k"],
            "silhouette": r["clustering"]["silhouette"],
            "global_rules": r["apriori"]["global"]["total_rules"],
            "cluster_rules": r["apriori"]["cluster_wise"]["total_rules"],
            "new_rules": r["apriori"]["cluster_wise"]["new_rules_count"],
        }

    return {
        "loaded": state.latest_results is not None,
        "has_uploaded_csv": UPLOAD_CSV_PATH.exists(),
        "active_source": state.active_source,
        "versions": {
            "python": platform.python_version(),
            "numpy": np.__version__,
            "pandas": pd.__version__,
            "scikit_learn": sklearn.__version__,
        },
        "last_run": last_summary,
    }


@app.post("/api/pipeline/run")
def run_pipeline_endpoint(req: PipelineRunRequest) -> Dict[str, Any]:
    """Execute full ML pipeline and persist results to disk + SQLite."""
    try:
        return execute_pipeline(req)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/data/upload")
async def upload_csv_endpoint(file: UploadFile = File(...)) -> Dict[str, Any]:
    """Validate and store a custom uploaded flight CSV as the active dataset."""
    raw = await file.read()
    try:
        df, profile = validate_uploaded_csv(raw)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    df.to_csv(UPLOAD_CSV_PATH, index=False)
    state.active_df = df
    state.active_source = "uploaded_csv"

    sample_rows = df.head(15).to_dict(orient="records")
    return {
        "filename": file.filename,
        "profile": profile,
        "sample_rows": sample_rows,
    }


@app.get("/api/results/latest")
def get_latest_results() -> Dict[str, Any]:
    """Return latest experiment JSON payload (auto-loaded from results.json)."""
    if state.latest_results is None:
        return execute_pipeline(PipelineRunRequest(n_rows=100_000, seed=42))
    return state.latest_results


@app.post("/api/predict")
def predict_flight_risk(req: PredictFlightRequest) -> Dict[str, Any]:
    """
    Live Flight Delay Risk Simulator:
    1. Scale features & predict K-Means cluster
    2. Discretize flight attributes into items
    3. Match triggered Cluster-wise Association Rules for that cluster
    """
    if state.model_bundle is None or state.latest_results is None:
        raise HTTPException(status_code=400, detail="No trained model loaded. Run the pipeline first.")

    flight_dict = req.model_dump()
    cluster_id = predict_single_cluster(flight_dict, state.model_bundle)

    profiles = state.latest_results["clustering"]["profiles"]
    cluster_profile = next((p for p in profiles if p["cluster"] == cluster_id), profiles[0])

    flight_items = discretize_single_flight(flight_dict)
    cluster_rules = state.latest_results["apriori"]["cluster_rules"]
    matched = match_cluster_rules(flight_items, cluster_id, cluster_rules)

    # Compute heuristic risk level combining cluster baseline + matched Major/Minor rules
    major_matched = [r for r in matched if r["consequent"] == "Delay=Major"]
    minor_matched = [r for r in matched if r["consequent"] == "Delay=Minor"]

    max_major_conf = max((r["confidence"] for r in major_matched), default=0.0)
    max_minor_conf = max((r["confidence"] for r in minor_matched), default=0.0)
    cluster_major_prob = cluster_profile["major"] / 100.0

    risk_score = min(
        0.99,
        max(
            cluster_major_prob,
            max_major_conf * 0.90 + 0.15 * max_minor_conf,
        ),
    )

    if max_major_conf >= 0.40 or cluster_profile["major"] >= 28.0:
        risk_level = "HIGH"
    elif max_major_conf >= 0.25 or max_minor_conf >= 0.35 or cluster_profile["delay"] >= 18.0:
        risk_level = "MODERATE"
    else:
        risk_level = "LOW"

    return {
        "predicted_cluster": int(cluster_id),
        "cluster_profile": cluster_profile,
        "discretized_items": flight_items,
        "risk_level": risk_level,
        "risk_score_pct": round(risk_score * 100.0, 1),
        "matched_rules_count": len(matched),
        "matched_major_count": len(major_matched),
        "matched_minor_count": len(minor_matched),
        "matched_rules": matched[:25],
    }


@app.get("/api/history")
def get_history(limit: int = Query(default=50, ge=1, le=200)) -> Dict[str, Any]:
    """List past experiment runs from SQLite."""
    return {"runs": db.list_history(limit=limit)}


@app.get("/api/history/{run_id}")
def load_history_run(run_id: str) -> Dict[str, Any]:
    """Load a specific historical run payload from SQLite."""
    run = db.get_run_results(run_id)
    if run is None:
        raise HTTPException(status_code=404, detail=f"Run '{run_id}' not found.")
    return run


@app.get("/api/flights")
def list_flights(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=5, le=100),
    cluster: Optional[int] = Query(default=None),
    carrier: Optional[str] = Query(default=None),
    delay_band: Optional[str] = Query(default=None),
) -> Dict[str, Any]:
    """Return paginated records from the active clustered dataset."""
    if state.active_df is None:
        if SIM_CSV_PATH.exists():
            state.active_df = pd.read_csv(SIM_CSV_PATH)
        else:
            raise HTTPException(status_code=404, detail="No active flight dataset available.")

    df = state.active_df
    if cluster is not None and "cluster" in df.columns:
        df = df[df["cluster"] == cluster]
    if carrier:
        df = df[df["carrier"] == carrier]
    if delay_band == "OnTime":
        df = df[df["dep_delay"] <= 14]
    elif delay_band == "Minor":
        df = df[(df["dep_delay"] > 14) & (df["dep_delay"] <= 60)]
    elif delay_band == "Major":
        df = df[df["dep_delay"] > 60]

    total = len(df)
    start = (page - 1) * page_size
    end = start + page_size
    slice_df = df.iloc[start:end].copy()
    return {
        "total": int(total),
        "page": int(page),
        "page_size": int(page_size),
        "total_pages": max(1, int(np.ceil(total / page_size))),
        "rows": slice_df.to_dict(orient="records"),
    }


@app.get("/api/export/rules.csv")
def export_rules_csv() -> Response:
    """Download all discovered Global and Cluster-wise rules as a clean CSV."""
    if state.latest_results is None:
        raise HTTPException(status_code=404, detail="No results available to export.")

    ap = state.latest_results["apriori"]
    all_rules = ap.get("global_rules", []) + ap.get("cluster_rules", [])

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "scope",
            "cluster",
            "is_new_vs_global",
            "antecedents",
            "consequent",
            "support_pct",
            "confidence_pct",
            "lift",
            "score",
        ]
    )
    for r in all_rules:
        writer.writerow(
            [
                r.get("scope", "global" if r.get("cluster") is None else f"cluster_{r['cluster']}"),
                "Global" if r.get("cluster") is None else r["cluster"],
                bool(r.get("is_new", False)),
                " AND ".join(r["antecedents"]),
                r["consequent"],
                round(r["support"] * 100.0, 4),
                round(r["confidence"] * 100.0, 2),
                r["lift"],
                r["score"],
            ]
        )

    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="aviation_association_rules.csv"'},
    )


@app.get("/api/export/report.html")
def export_report_html() -> HTMLResponse:
    """Download self-contained printable HTML executive report."""
    if state.latest_results is None:
        raise HTTPException(status_code=404, detail="No results available to export.")
    html_str = generate_html_report(state.latest_results)
    return HTMLResponse(
        content=html_str,
        headers={"Content-Disposition": 'attachment; filename="aviation_kmeans_apriori_report.html"'},
    )
