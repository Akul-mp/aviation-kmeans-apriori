"""SQLite persistence for experiment runs."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional


class ExperimentDB:
    """Manages SQLite storage of experiment metadata and serialized results."""

    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path))
        conn.row_factory = sqlite3.Row
        return conn

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS experiments (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    run_id TEXT UNIQUE NOT NULL,
                    timestamp TEXT NOT NULL,
                    source TEXT NOT NULL,
                    n_rows INTEGER NOT NULL,
                    seed INTEGER NOT NULL,
                    k INTEGER NOT NULL,
                    k_mode TEXT NOT NULL,
                    silhouette REAL NOT NULL,
                    min_sup REAL NOT NULL,
                    min_conf REAL NOT NULL,
                    min_lift REAL NOT NULL,
                    max_len INTEGER NOT NULL,
                    global_rules INTEGER NOT NULL,
                    cluster_rules INTEGER NOT NULL,
                    new_rules INTEGER NOT NULL,
                    global_max_lift REAL NOT NULL,
                    cluster_max_lift REAL NOT NULL,
                    global_runtime_s REAL NOT NULL,
                    cluster_runtime_s REAL NOT NULL,
                    total_runtime_s REAL NOT NULL,
                    results_json TEXT NOT NULL
                )
                """
            )
            conn.commit()

    def save_run(self, results: Dict[str, Any]) -> None:
        meta = results["meta"]
        dataset = results["dataset"]
        clustering = results["clustering"]
        ap = results["apriori"]
        params = ap["params"]
        g = ap["global"]
        cw = ap["cluster_wise"]

        with self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO experiments (
                    run_id, timestamp, source, n_rows, seed, k, k_mode, silhouette,
                    min_sup, min_conf, min_lift, max_len,
                    global_rules, cluster_rules, new_rules,
                    global_max_lift, cluster_max_lift,
                    global_runtime_s, cluster_runtime_s, total_runtime_s,
                    results_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    meta["run_id"],
                    meta["timestamp"],
                    meta["source"],
                    int(dataset["n_rows"]),
                    int(meta["seed"]),
                    int(clustering["k"]),
                    str(clustering["k_mode"]),
                    float(clustering["silhouette"]),
                    float(params["min_sup"]),
                    float(params["min_conf"]),
                    float(params["min_lift"]),
                    int(params["max_len"]),
                    int(g["total_rules"]),
                    int(cw["total_rules"]),
                    int(cw["new_rules_count"]),
                    float(g["max_lift"]),
                    float(cw["max_lift"]),
                    float(g["runtime_s"]),
                    float(cw["runtime_s"]),
                    float(meta["total_runtime_s"]),
                    json.dumps(results),
                ),
            )
            conn.commit()

    def list_history(self, limit: int = 50) -> List[Dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT
                    run_id, timestamp, source, n_rows, seed, k, k_mode, silhouette,
                    min_sup, min_conf, min_lift, max_len,
                    global_rules, cluster_rules, new_rules,
                    global_max_lift, cluster_max_lift,
                    global_runtime_s, cluster_runtime_s, total_runtime_s
                FROM experiments
                ORDER BY id DESC
                LIMIT ?
                """,
                (limit,),
            ).fetchall()
        return [dict(r) for r in rows]

    def get_run_results(self, run_id: str) -> Optional[Dict[str, Any]]:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT results_json FROM experiments WHERE run_id = ?",
                (run_id,),
            ).fetchone()
        if row is None:
            return None
        return json.loads(row["results_json"])
