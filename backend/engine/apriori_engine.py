"""Attribute Discretization & Custom NumPy Bitwise-AND Apriori Engine."""

from __future__ import annotations

import time
from typing import Any, Dict, List, Optional, Set, Tuple

import numpy as np
import pandas as pd

TARGET_CONSEQUENTS: List[str] = ["Delay=Major", "Delay=Minor"]

# Precomputed popcount lookup table for uint8 (0..255) for fast bitwise-AND support counting
_POPCOUNT_LUT = np.array([bin(i).count("1") for i in range(256)], dtype=np.uint32)


def discretize_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    """
    Convert continuous/raw flight columns into exact categorical transaction bands.

    Exact bands:
    - Carrier: AL1..AL8
    - Airport: Hub / Regional
    - TimeBand: EarlyMorning (<8), Morning (8-12), Afternoon (12-16), Evening (16-20), Night (20-24)
    - Season: Winter (12,1,2), Spring (3,4,5), Monsoon/Summer (6,7,8), Autumn (9,10,11)
    - DayType: Weekday (dow<5) / Weekend (dow>=5)
    - Distance: Short (<600), Medium (600-1500), Long (>1500)
    - Weather: Clear (<3.0), Moderate (3.0-6.0), Severe (>6.0)
    - TaxiOut: Normal (<=18), Long (18-30), VeryLong (>30)
    - Congestion: Low (<1.2), Medium (1.2-2.0), High (>2.0)
    - PriorDelay: None (<=0), Minor (0-30], Major (>30)
    - Delay: OnTime (<=14), Minor (15-60), Major (>60)
    """
    h = df["hour"].to_numpy()
    m = df["month"].to_numpy()
    dow = df["dow"].to_numpy()
    dist = df["distance"].to_numpy()
    w = df["weather"].to_numpy()
    taxi = df["taxi_out"].to_numpy()
    cong = df["congestion"].to_numpy()
    prior = df["prior_delay"].to_numpy()
    delay = df["dep_delay"].to_numpy()

    time_band = np.select(
        [h < 8, h < 12, h < 16, h < 20],
        ["EarlyMorning", "Morning", "Afternoon", "Evening"],
        default="Night",
    )

    season = np.select(
        [np.isin(m, [12, 1, 2]), np.isin(m, [3, 4, 5]), np.isin(m, [6, 7, 8])],
        ["Winter", "Spring", "Monsoon/Summer"],
        default="Autumn",
    )

    day_type = np.where(dow < 5, "Weekday", "Weekend")
    airport = np.where(df["hub"].to_numpy(dtype=bool), "Hub", "Regional")
    dist_band = np.select([dist < 600, dist <= 1500], ["Short", "Medium"], default="Long")
    weather_band = np.select([w < 3.0, w <= 6.0], ["Clear", "Moderate"], default="Severe")
    taxi_band = np.select([taxi <= 18.0, taxi <= 30.0], ["Normal", "Long"], default="VeryLong")
    cong_band = np.select([cong < 1.2, cong <= 2.0], ["Low", "Medium"], default="High")
    prior_band = np.select([prior <= 0.0, prior <= 30.0], ["None", "Minor"], default="Major")
    delay_band = np.select([delay <= 14.0, delay <= 60.0], ["OnTime", "Minor"], default="Major")

    disc = pd.DataFrame(
        {
            "Carrier": df["carrier"].astype(str).to_numpy(),
            "Airport": airport,
            "TimeBand": time_band,
            "Season": season,
            "DayType": day_type,
            "Distance": dist_band,
            "Weather": weather_band,
            "TaxiOut": taxi_band,
            "Congestion": cong_band,
            "PriorDelay": prior_band,
            "Delay": delay_band,
        },
        index=df.index,
    )
    return disc


def discretize_single_flight(flight: Dict[str, Any]) -> List[str]:
    """Discretize a single flight's input parameters into antecedent item strings."""
    h = float(flight["hour"])
    m = int(flight["month"])
    dow = int(flight["dow"])
    dist = float(flight["distance"])
    w = float(flight["weather"])
    taxi = float(flight["taxi_out"])
    cong = float(flight["congestion"])
    prior = float(flight["prior_delay"])
    hub = bool(flight["hub"])

    time_band = (
        "EarlyMorning" if h < 8 else
        "Morning" if h < 12 else
        "Afternoon" if h < 16 else
        "Evening" if h < 20 else
        "Night"
    )
    season = (
        "Winter" if m in (12, 1, 2) else
        "Spring" if m in (3, 4, 5) else
        "Monsoon/Summer" if m in (6, 7, 8) else
        "Autumn"
    )
    day_type = "Weekday" if dow < 5 else "Weekend"
    airport = "Hub" if hub else "Regional"
    dist_band = "Short" if dist < 600 else ("Medium" if dist <= 1500 else "Long")
    weather_band = "Clear" if w < 3.0 else ("Moderate" if w <= 6.0 else "Severe")
    taxi_band = "Normal" if taxi <= 18.0 else ("Long" if taxi <= 30.0 else "VeryLong")
    cong_band = "Low" if cong < 1.2 else ("Medium" if cong <= 2.0 else "High")
    prior_band = "None" if prior <= 0.0 else ("Minor" if prior <= 30.0 else "Major")

    return [
        f"Carrier={flight['carrier']}",
        f"Airport={airport}",
        f"TimeBand={time_band}",
        f"Season={season}",
        f"DayType={day_type}",
        f"Distance={dist_band}",
        f"Weather={weather_band}",
        f"TaxiOut={taxi_band}",
        f"Congestion={cong_band}",
        f"PriorDelay={prior_band}",
    ]


def onehot(disc: pd.DataFrame) -> Tuple[np.ndarray, List[str], np.ndarray, int]:
    """
    One-hot encode discretized DataFrame into bit-packed uint8 columns for fast bitwise-AND Apriori.

    Returns:
      - packed_cols: uint8 array of shape (n_items, ceil(n_rows / 8))
      - items: list of 'Attr=Val' strings
      - grp: int array mapping each item index to its attribute group ID
      - n_rows: number of transactions
    """
    n_rows = len(disc)
    items: List[str] = []
    grp_list: List[int] = []
    packed_list: List[np.ndarray] = []

    for g_idx, col in enumerate(disc.columns):
        vals = disc[col].to_numpy()
        uniq = sorted(pd.unique(vals))
        for val in uniq:
            item_name = f"{col}={val}"
            mask = (vals == val).astype(np.uint8)
            packed = np.packbits(mask)
            items.append(item_name)
            grp_list.append(g_idx)
            packed_list.append(packed)

    packed_cols = np.vstack(packed_list) if packed_list else np.empty((0, 0), dtype=np.uint8)
    grp = np.array(grp_list, dtype=np.int32)
    return packed_cols, items, grp, n_rows


def _bit_support_count(bit_vec: np.ndarray) -> int:
    return int(_POPCOUNT_LUT[bit_vec].sum())


def apriori(
    packed_cols: np.ndarray,
    items: List[str],
    grp: np.ndarray,
    n_rows: int,
    min_sup: float = 0.01,
    max_len: int = 4,
) -> Tuple[Dict[int, List[Tuple[int, ...]]], Dict[Tuple[int, ...], float]]:
    """
    Custom NumPy bitwise-AND Apriori with same-attribute-group pruning (grp[a[-1]] != grp[b[-1]]).
    """
    if n_rows == 0 or len(items) == 0:
        return {}, {}

    min_count = max(1, int(np.ceil(min_sup * n_rows)))
    freq_by_len: Dict[int, List[Tuple[int, ...]]] = {}
    sup_map: Dict[Tuple[int, ...], float] = {}
    bit_cache: Dict[Tuple[int, ...], np.ndarray] = {}

    # Level 1
    l1: List[Tuple[int, ...]] = []
    for idx in range(len(items)):
        vec = packed_cols[idx]
        cnt = _bit_support_count(vec)
        if cnt >= min_count:
            key = (idx,)
            l1.append(key)
            sup_map[key] = cnt / n_rows
            bit_cache[key] = vec

    if not l1:
        return {}, {}

    freq_by_len[1] = l1
    prev_level = l1

    for k in range(2, max_len + 1):
        prev_set: Set[Tuple[int, ...]] = set(prev_level)
        curr_level: List[Tuple[int, ...]] = []
        next_cache: Dict[Tuple[int, ...], np.ndarray] = {}

        m = len(prev_level)
        for i in range(m):
            a = prev_level[i]
            prefix_a = a[:-1]
            last_a = a[-1]
            vec_a = bit_cache[a]
            grp_a = grp[last_a]

            for j in range(i + 1, m):
                b = prev_level[j]
                if b[:-1] != prefix_a:
                    # prev_level is lexicographically sorted, so no further j matches prefix_a
                    break
                last_b = b[-1]
                # Same-attribute-group pruning
                if grp_a == grp[last_b]:
                    continue

                cand = a + (last_b,)

                # Downward closure pruning for k >= 3
                if k >= 3:
                    valid = True
                    for drop_pos in range(k - 2):
                        sub = cand[:drop_pos] + cand[drop_pos + 1:]
                        if sub not in prev_set:
                            valid = False
                            break
                    if not valid:
                        continue

                vec_c = vec_a & packed_cols[last_b]
                cnt = _bit_support_count(vec_c)
                if cnt >= min_count:
                    curr_level.append(cand)
                    sup_map[cand] = cnt / n_rows
                    next_cache[cand] = vec_c

        if not curr_level:
            break
        freq_by_len[k] = curr_level
        prev_level = curr_level
        bit_cache = next_cache

    return freq_by_len, sup_map


def rules(
    freq_by_len: Dict[int, List[Tuple[int, ...]]],
    sup_map: Dict[Tuple[int, ...], float],
    items: List[str],
    targets: Optional[List[str]] = None,
    min_conf: float = 0.30,
    min_lift: float = 2.0,
    cluster_id: Optional[int] = None,
) -> List[Dict[str, Any]]:
    """
    Generate association rules targeting Delay=Major / Delay=Minor from frequent itemsets.
    """
    if targets is None:
        targets = TARGET_CONSEQUENTS

    item_to_idx = {name: idx for idx, name in enumerate(items)}
    target_indices = {item_to_idx[t]: t for t in targets if t in item_to_idx}
    if not target_indices:
        return []

    discovered: List[Dict[str, Any]] = []
    for k, itemsets in freq_by_len.items():
        if k < 2:
            continue
        for iset in itemsets:
            iset_sup = sup_map[iset]
            for t_idx, t_name in target_indices.items():
                if t_idx not in iset:
                    continue
                ant = tuple(x for x in iset if x != t_idx)
                ant_sup = sup_map.get(ant)
                con_sup = sup_map.get((t_idx,))
                if not ant_sup or not con_sup:
                    continue
                conf = iset_sup / ant_sup
                lift = conf / con_sup
                if conf >= min_conf and lift >= min_lift:
                    ant_items = [items[x] for x in ant]
                    score = lift * conf
                    discovered.append(
                        {
                            "cluster": cluster_id,
                            "antecedents": ant_items,
                            "consequent": t_name,
                            "support": round(float(iset_sup), 6),
                            "confidence": round(float(conf), 6),
                            "lift": round(float(lift), 4),
                            "score": round(float(score), 4),
                            "rule_len": len(ant_items),
                        }
                    )

    discovered.sort(key=lambda r: (r["score"], r["lift"], r["confidence"]), reverse=True)
    return discovered


def _summarize_rule_set(rule_list: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Safely summarize a rule list without crashing when empty."""
    if not rule_list:
        return {
            "total_rules": 0,
            "major_rules": 0,
            "minor_rules": 0,
            "mean_lift": 0.0,
            "max_lift": 0.0,
            "mean_conf": 0.0,
            "max_conf": 0.0,
        }
    lifts = [r["lift"] for r in rule_list]
    confs = [r["confidence"] for r in rule_list]
    major_cnt = sum(1 for r in rule_list if r["consequent"] == "Delay=Major")
    minor_cnt = sum(1 for r in rule_list if r["consequent"] == "Delay=Minor")
    return {
        "total_rules": len(rule_list),
        "major_rules": int(major_cnt),
        "minor_rules": int(minor_cnt),
        "mean_lift": round(float(np.mean(lifts)), 3),
        "max_lift": round(float(np.max(lifts)), 3),
        "mean_conf": round(float(np.mean(confs)), 4),
        "max_conf": round(float(np.max(confs)), 4),
    }


def _rule_signature(rule: Dict[str, Any]) -> Tuple[Tuple[str, ...], str]:
    return (tuple(sorted(rule["antecedents"])), rule["consequent"])


def run_apriori_pipeline(
    df_clustered: pd.DataFrame,
    k: int,
    min_sup: float = 0.01,
    min_conf: float = 0.30,
    min_lift: float = 2.0,
    max_len: int = 4,
) -> Dict[str, Any]:
    """
    Run Global Apriori and Cluster-wise Apriori (clusters 0..K-1),
    comparing runtimes, itemset counts, rule counts, lift metrics, and newly uncovered rules.
    """
    disc_all = discretize_dataframe(df_clustered)

    # 1. Global Apriori
    t0 = time.perf_counter()
    g_packed, g_items, g_grp, g_n = onehot(disc_all)
    g_freq, g_sup = apriori(g_packed, g_items, g_grp, g_n, min_sup=min_sup, max_len=max_len)
    global_rules = rules(
        g_freq,
        g_sup,
        g_items,
        targets=TARGET_CONSEQUENTS,
        min_conf=min_conf,
        min_lift=min_lift,
        cluster_id=None,
    )
    global_time = round(time.perf_counter() - t0, 4)
    global_itemsets = sum(len(v) for v in g_freq.values())
    global_summary = _summarize_rule_set(global_rules)
    global_sigs = {_rule_signature(r) for r in global_rules}

    for r in global_rules:
        r["is_new"] = False
        r["scope"] = "global"

    # 2. Cluster-wise Apriori
    t1 = time.perf_counter()
    cluster_rules_all: List[Dict[str, Any]] = []
    per_cluster_stats: List[Dict[str, Any]] = []
    total_cluster_itemsets = 0

    clusters_arr = df_clustered["cluster"].to_numpy()
    for cid in range(k):
        tc0 = time.perf_counter()
        mask = clusters_arr == cid
        disc_c = disc_all.iloc[mask]
        c_packed, c_items, c_grp, c_n = onehot(disc_c)
        c_freq, c_sup = apriori(c_packed, c_items, c_grp, c_n, min_sup=min_sup, max_len=max_len)
        c_rules = rules(
            c_freq,
            c_sup,
            c_items,
            targets=TARGET_CONSEQUENTS,
            min_conf=min_conf,
            min_lift=min_lift,
            cluster_id=int(cid),
        )
        c_time = round(time.perf_counter() - tc0, 4)
        c_itemsets = sum(len(v) for v in c_freq.values())
        total_cluster_itemsets += c_itemsets

        new_cnt = 0
        for r in c_rules:
            is_new = _rule_signature(r) not in global_sigs
            r["is_new"] = bool(is_new)
            r["scope"] = f"cluster_{cid}"
            if is_new:
                new_cnt += 1

        c_sum = _summarize_rule_set(c_rules)
        c_sum["cluster"] = int(cid)
        c_sum["n_flights"] = int(c_n)
        c_sum["itemsets"] = int(c_itemsets)
        c_sum["new_rules"] = int(new_cnt)
        c_sum["runtime_s"] = c_time
        per_cluster_stats.append(c_sum)
        cluster_rules_all.extend(c_rules)

    cluster_time = round(time.perf_counter() - t1, 4)
    cluster_rules_all.sort(key=lambda r: (r["score"], r["lift"], r["confidence"]), reverse=True)
    cluster_summary = _summarize_rule_set(cluster_rules_all)

    new_rules_list = [r for r in cluster_rules_all if r["is_new"]]
    unique_new_sigs = {_rule_signature(r) for r in new_rules_list}

    speedup = round(global_time / cluster_time, 2) if cluster_time > 0 else 1.0

    return {
        "params": {
            "min_sup": float(min_sup),
            "min_conf": float(min_conf),
            "min_lift": float(min_lift),
            "max_len": int(max_len),
        },
        "global": {
            **global_summary,
            "itemsets": int(global_itemsets),
            "runtime_s": global_time,
        },
        "cluster_wise": {
            **cluster_summary,
            "itemsets": int(total_cluster_itemsets),
            "new_rules_count": len(new_rules_list),
            "unique_new_rules_count": len(unique_new_sigs),
            "runtime_s": cluster_time,
            "speedup_vs_global": speedup,
        },
        "per_cluster": per_cluster_stats,
        "top_global": global_rules[:15],
        "top_cluster": cluster_rules_all[:15],
        "global_rules": global_rules,
        "cluster_rules": cluster_rules_all,
        "new_rules": new_rules_list,
    }


def match_cluster_rules(
    flight_items: List[str],
    cluster_id: int,
    cluster_rules: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """Match all discovered Cluster-wise Association Rules for the flight's predicted cluster."""
    item_set = set(flight_items)
    matched = [
        r for r in cluster_rules
        if r.get("cluster") == cluster_id and set(r["antecedents"]).issubset(item_set)
    ]
    matched.sort(key=lambda r: (r["confidence"], r["lift"]), reverse=True)
    return matched
