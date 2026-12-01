"""US DOT BTS-Style Flight Data Generator & Custom CSV Validator."""

from __future__ import annotations

import io
from typing import Tuple, Dict, Any, List
import numpy as np
import pandas as pd

CARRIERS: List[str] = ["AL1", "AL2", "AL3", "AL4", "AL5", "AL6", "AL7", "AL8"]
CARRIER_WEIGHTS = np.array([0.22, 0.19, 0.16, 0.13, 0.10, 0.09, 0.07, 0.04], dtype=np.float64)
CARRIER_BIAS = np.array([0.0, 2.0, -1.0, 4.0, 1.0, 6.0, 3.0, 8.0], dtype=np.float64)

N_AIRPORTS = 24
N_HUBS = 8
VALID_CAUSES = {"Weather", "NAS-Congestion", "Late-Aircraft", "Carrier"}

REQUIRED_UPLOAD_COLUMNS = [
    "carrier",
    "hub",
    "month",
    "dow",
    "hour",
    "distance",
    "weather",
    "congestion",
    "prior_delay",
    "taxi_out",
    "dep_delay",
]


def generate_flights(n_rows: int = 100_000, seed: int = 42) -> pd.DataFrame:
    """
    Generate realistic US DOT BTS-style synthetic flight operational data.

    Preserves exact schema and distributions:
    - 8 airlines (AL1-AL8) with specified traffic shares and delay biases
    - 24 airports (0-23), first 8 hubs (3x traffic, base congestion 1.4-2.2)
      vs 16 regional (1x traffic, base congestion 0.5-1.1)
    - Seasonal weather, peak-hour congestion, bimodal lognormal distance,
      cascading prior_delay, taxi_out, dep_delay (~70% on-time), cancelled, cause.
    """
    rng = np.random.default_rng(seed)
    n = int(n_rows)

    # 1. Carrier assignment
    carrier_idx = rng.choice(len(CARRIERS), size=n, p=CARRIER_WEIGHTS)
    carrier = np.array(CARRIERS, dtype=object)[carrier_idx]
    c_bias = CARRIER_BIAS[carrier_idx]

    # 2. Origin airport (0..7 hubs have 3x traffic weight vs 8..23 regional)
    airport_weights = np.array([3.0] * N_HUBS + [1.0] * (N_AIRPORTS - N_HUBS), dtype=np.float64)
    airport_weights /= airport_weights.sum()
    origin = rng.choice(N_AIRPORTS, size=n, p=airport_weights)
    hub = origin < N_HUBS

    # Per-airport base congestion
    airport_base_cong = np.empty(N_AIRPORTS, dtype=np.float64)
    airport_base_cong[:N_HUBS] = rng.uniform(1.4, 2.2, size=N_HUBS)
    airport_base_cong[N_HUBS:] = rng.uniform(0.5, 1.1, size=N_AIRPORTS - N_HUBS)
    base_cong = airport_base_cong[origin]

    # 3. Temporal attributes
    month = rng.integers(1, 13, size=n)
    dow = rng.integers(0, 7, size=n)
    hour = np.clip(np.round(rng.normal(13.5, 4.3, size=n)), 5, 23).astype(int)

    # 4. Bimodal lognormal distance (short/medium vs transcontinental/long-haul)
    is_long_mode = rng.random(n) < 0.32
    log_dist = np.where(
        is_long_mode,
        rng.normal(7.35, 0.38, size=n),
        rng.normal(6.25, 0.45, size=n),
    )
    distance = np.clip(np.round(np.exp(log_dist)), 120, 4800).astype(int)

    # 5. Seasonal weather severity (0-10): elevated in Winter (12,1,2) & Monsoon/Summer (6,7,8)
    seasonal_boost = np.where(
        np.isin(month, [12, 1, 2, 6, 7, 8]),
        1.15,
        np.where(np.isin(month, [3, 4, 5]), 0.65, 0.45),
    )
    storm_event = rng.random(n) < np.where(np.isin(month, [12, 1, 2, 6, 7, 8]), 0.14, 0.06)
    weather_raw = np.where(
        storm_event,
        rng.normal(7.2, 1.3, size=n),
        rng.gamma(shape=1.6, scale=1.1, size=n) + seasonal_boost,
    )
    weather = np.round(np.clip(weather_raw, 0.0, 10.0), 2)

    # 6. Peak-hour congestion (0.2-3.5)
    morning_peak = np.exp(-0.5 * ((hour - 8.5) / 1.8) ** 2)
    evening_peak = np.exp(-0.5 * ((hour - 18.0) / 2.2) ** 2)
    weekday_boost = np.where(dow < 5, 1.08, 0.90)
    peak_factor = 0.62 + 0.48 * np.maximum(morning_peak, evening_peak)
    cong_raw = base_cong * peak_factor * weekday_boost + 0.08 * weather + rng.normal(0.0, 0.18, size=n)
    congestion = np.round(np.clip(cong_raw, 0.2, 3.5), 2)

    # 7. Cascading prior_delay (0-180)
    # Increases later in the day, with congestion, weather, and carrier bias
    cascade_prob = np.clip(
        0.10 + 0.015 * np.maximum(hour - 8, 0) + 0.08 * (congestion > 1.8) + 0.10 * (weather > 5.5),
        0.05,
        0.68,
    )
    has_prior = rng.random(n) < cascade_prob
    prior_mag = rng.gamma(shape=1.7, scale=16.0, size=n) + 2.5 * weather + 6.0 * np.maximum(congestion - 1.5, 0)
    prior_delay = np.where(has_prior, np.clip(np.round(prior_mag), 1, 180), 0.0).astype(float)

    # 8. Taxi-out duration (3-70 min)
    taxi_raw = (
        9.5
        + 4.5 * hub.astype(float)
        + 5.2 * congestion
        + 0.75 * weather
        + rng.normal(0.0, 3.2, size=n)
    )
    taxi_out = np.round(np.clip(taxi_raw, 3.0, 70.0), 1)

    # 9. Departure delay (centered so ~70% are on-time <= 14 min)
    weather_eff = np.where(weather > 6.0, (weather - 5.0) * 9.5, np.maximum(weather - 2.5, 0.0) * 2.2)
    cong_eff = np.where(congestion > 1.8, (congestion - 1.5) * 14.0, np.maximum(congestion - 1.0, 0.0) * 4.5)
    prior_eff = 0.72 * prior_delay
    taxi_eff = 0.42 * np.maximum(taxi_out - 18.0, 0.0)
    carrier_eff = c_bias + rng.normal(0.0, 5.5, size=n)

    # Base offset tuned so ~70% have dep_delay <= 14
    latent_delay = -8.2 + carrier_eff + weather_eff + cong_eff + prior_eff + taxi_eff
    # Add occasional severe operational spikes for high-risk combinations
    severe_spike = (weather > 6.5) & (congestion > 1.9) & (rng.random(n) < 0.35)
    latent_delay = np.where(severe_spike, latent_delay + rng.uniform(25, 65, size=n), latent_delay)
    dep_delay = np.round(np.clip(latent_delay, -25.0, 360.0), 1)

    # 10. Cancellation indicator
    cancel_prob = np.clip(
        0.004
        + 0.045 * (weather > 7.5).astype(float)
        + 0.025 * (congestion > 2.6).astype(float)
        + 0.060 * (dep_delay > 140).astype(float),
        0.0,
        0.35,
    )
    cancelled = rng.random(n) < cancel_prob

    # 11. Primary delay cause among ['Weather', 'NAS-Congestion', 'Late-Aircraft', 'Carrier']
    comp_weather = weather_eff
    comp_nas = cong_eff + taxi_eff
    comp_late = prior_eff
    comp_carrier = np.maximum(c_bias + 4.0, 1.0)
    cause_scores = np.vstack([comp_weather, comp_nas, comp_late, comp_carrier])  # (4, n)
    cause_labels = np.array(["Weather", "NAS-Congestion", "Late-Aircraft", "Carrier"], dtype=object)
    cause = cause_labels[np.argmax(cause_scores, axis=0)]

    df = pd.DataFrame(
        {
            "carrier": carrier,
            "origin": origin.astype(int),
            "hub": hub.astype(bool),
            "month": month.astype(int),
            "dow": dow.astype(int),
            "hour": hour.astype(int),
            "distance": distance.astype(int),
            "weather": weather.astype(float),
            "congestion": congestion.astype(float),
            "prior_delay": prior_delay.astype(float),
            "taxi_out": taxi_out.astype(float),
            "dep_delay": dep_delay.astype(float),
            "cancelled": cancelled.astype(bool),
            "cause": cause,
        }
    )
    return df


def validate_uploaded_csv(raw_bytes: bytes) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """Parse and validate an uploaded flight CSV file against the required schema."""
    try:
        df = pd.read_csv(io.BytesIO(raw_bytes))
    except Exception as exc:
        raise ValueError(f"Failed to parse CSV file: {exc}") from exc

    df.columns = [str(c).strip().lower() for c in df.columns]
    missing = [col for col in REQUIRED_UPLOAD_COLUMNS if col not in df.columns]
    if missing:
        raise ValueError(
            f"Uploaded CSV is missing required columns: {', '.join(missing)}. "
            f"Required: {', '.join(REQUIRED_UPLOAD_COLUMNS)}"
        )

    if len(df) < 100:
        raise ValueError("Uploaded CSV must contain at least 100 flight rows for clustering and rule mining.")

    # Coerce types safely
    df["carrier"] = df["carrier"].astype(str).str.strip()
    if df["hub"].dtype == object:
        df["hub"] = df["hub"].astype(str).str.strip().str.lower().isin(["true", "1", "yes", "hub"])
    else:
        df["hub"] = df["hub"].astype(bool)

    numeric_cols = [
        "month",
        "dow",
        "hour",
        "distance",
        "weather",
        "congestion",
        "prior_delay",
        "taxi_out",
        "dep_delay",
    ]
    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    df = df.dropna(subset=numeric_cols + ["carrier"]).reset_index(drop=True)
    if len(df) < 100:
        raise ValueError("Fewer than 100 valid rows remain after removing rows with invalid numeric fields.")

    df["month"] = df["month"].clip(1, 12).astype(int)
    df["dow"] = df["dow"].clip(0, 6).astype(int)
    df["hour"] = df["hour"].clip(0, 23).astype(int)
    df["distance"] = df["distance"].clip(50, 10000).astype(float)
    df["weather"] = df["weather"].clip(0.0, 10.0).astype(float)
    df["congestion"] = df["congestion"].clip(0.0, 5.0).astype(float)
    df["prior_delay"] = df["prior_delay"].clip(0.0, 600.0).astype(float)
    df["taxi_out"] = df["taxi_out"].clip(1.0, 180.0).astype(float)

    if "origin" not in df.columns:
        df["origin"] = np.where(df["hub"], 0, 8)
    else:
        df["origin"] = pd.to_numeric(df["origin"], errors="coerce").fillna(0).astype(int)

    if "cancelled" not in df.columns:
        df["cancelled"] = False
    elif df["cancelled"].dtype == object:
        df["cancelled"] = df["cancelled"].astype(str).str.strip().str.lower().isin(["true", "1", "yes"])
    else:
        df["cancelled"] = df["cancelled"].astype(bool)

    if "cause" not in df.columns:
        df["cause"] = np.where(
            df["weather"] > 6.0,
            "Weather",
            np.where(
                df["prior_delay"] > 15.0,
                "Late-Aircraft",
                np.where(df["congestion"] > 1.8, "NAS-Congestion", "Carrier"),
            ),
        )
    else:
        df["cause"] = df["cause"].astype(str).where(df["cause"].isin(VALID_CAUSES), "Carrier")

    profile = summarize_dataset(df)
    return df, profile


def summarize_dataset(df: pd.DataFrame) -> Dict[str, Any]:
    """Compute high-level dataset summary statistics."""
    n = len(df)
    on_time = float((df["dep_delay"] <= 14).mean() * 100.0)
    minor = float(((df["dep_delay"] > 14) & (df["dep_delay"] <= 60)).mean() * 100.0)
    major = float((df["dep_delay"] > 60).mean() * 100.0)
    return {
        "n_rows": int(n),
        "n_carriers": int(df["carrier"].nunique()),
        "hub_pct": round(float(df["hub"].mean() * 100.0), 2),
        "on_time_pct": round(on_time, 2),
        "minor_delay_pct": round(minor, 2),
        "major_delay_pct": round(major, 2),
        "cancel_pct": round(float(df["cancelled"].mean() * 100.0), 2),
        "mean_dep_delay": round(float(df["dep_delay"].mean()), 2),
    }
