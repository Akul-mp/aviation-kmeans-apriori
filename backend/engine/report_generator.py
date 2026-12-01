"""Self-contained Printable HTML Report Generator."""

from __future__ import annotations

import html
from typing import Any, Dict, List


def generate_html_report(results: Dict[str, Any]) -> str:
    """
    Generate a self-contained, printable executive HTML report for the experiment run.
    Includes fixed `* { box-sizing: border-box; }` CSS and print-friendly layout.
    """
    meta = results.get("meta", {})
    dataset = results.get("dataset", {})
    clustering = results.get("clustering", {})
    ap = results.get("apriori", {})
    g = ap.get("global", {})
    cw = ap.get("cluster_wise", {})
    params = ap.get("params", {})

    profiles: List[Dict[str, Any]] = clustering.get("profiles", [])
    per_cluster: List[Dict[str, Any]] = ap.get("per_cluster", [])
    top_global: List[Dict[str, Any]] = ap.get("top_global", [])[:12]
    top_cluster: List[Dict[str, Any]] = ap.get("top_cluster", [])[:15]
    new_rules: List[Dict[str, Any]] = ap.get("new_rules", [])[:15]

    def _fmt_rule_pills(ants: List[str]) -> str:
        return " + ".join(
            f'<span class="pill">{html.escape(a)}</span>' for a in ants
        )

    profile_rows = "\n".join(
        f"""
        <tr>
          <td><strong>Cluster {p['cluster']}</strong><br><small>{html.escape(p.get('label', ''))}</small></td>
          <td>{p['n']:,} ({p['pct']}%)</td>
          <td>{p['distance']:.0f} mi</td>
          <td>{p['hour']:.1f} h</td>
          <td>{p['taxi']:.1f} m</td>
          <td>{p['weather']:.2f}</td>
          <td>{p['cong']:.2f}</td>
          <td>{p['prior']:.1f} m</td>
          <td><strong>{p['delay']:.1f} m</strong></td>
          <td class="warn">{p['major']:.1f}%</td>
          <td>{p['cancel']:.2f}%</td>
        </tr>
        """
        for p in profiles
    )

    per_cluster_rows = "\n".join(
        f"""
        <tr>
          <td><strong>Cluster {pc['cluster']}</strong></td>
          <td>{pc['n_flights']:,}</td>
          <td>{pc['itemsets']:,}</td>
          <td><strong>{pc['total_rules']}</strong></td>
          <td>{pc['major_rules']}</td>
          <td>{pc['minor_rules']}</td>
          <td class="gold-text"><strong>{pc['new_rules']}</strong></td>
          <td>{pc['mean_lift']:.2f}x</td>
          <td>{pc['max_lift']:.2f}x</td>
          <td>{pc['runtime_s']:.3f}s</td>
        </tr>
        """
        for pc in per_cluster
    )

    def _rule_rows(rule_list: List[Dict[str, Any]], show_cluster: bool = True) -> str:
        if not rule_list:
            return '<tr><td colspan="6" style="text-align:center;color:#64748b;">No rules matched the configured thresholds.</td></tr>'
        out = []
        for r in rule_list:
            c_label = f"Cluster {r['cluster']}" if r.get("cluster") is not None else "Global"
            new_badge = '<span class="badge-new">NEW</span>' if r.get("is_new") else ""
            con_cls = "badge-major" if r["consequent"] == "Delay=Major" else "badge-minor"
            out.append(
                f"""
                <tr>
                  {"<td><strong>" + c_label + "</strong> " + new_badge + "</td>" if show_cluster else ""}
                  <td>{_fmt_rule_pills(r['antecedents'])}</td>
                  <td><span class="{con_cls}">{html.escape(r['consequent'])}</span></td>
                  <td>{r['support'] * 100:.2f}%</td>
                  <td><strong>{r['confidence'] * 100:.1f}%</strong></td>
                  <td><strong>{r['lift']:.2f}x</strong></td>
                </tr>
                """
            )
        return "\n".join(out)

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Aviation K-Means &amp; Association Rule Mining Report</title>
  <style>
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0;
      padding: 32px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Arial, sans-serif;
      color: #0f172a;
      background: #f8fafc;
      line-height: 1.5;
    }}
    .container {{
      max-width: 1140px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 20px rgba(11, 31, 58, 0.08);
    }}
    header {{
      background: linear-gradient(135deg, #0B1F3A 0%, #14325B 100%);
      color: #ffffff;
      padding: 28px 36px;
      border-bottom: 4px solid #C5A059;
    }}
    header h1 {{
      margin: 0 0 6px 0;
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }}
    header p {{
      margin: 0;
      color: #cbd5e1;
      font-size: 14px;
    }}
    .meta-strip {{
      display: flex;
      flex-wrap: wrap;
      gap: 18px;
      margin-top: 14px;
      font-size: 12px;
      color: #e2e8f0;
    }}
    .meta-strip span strong {{ color: #C5A059; }}
    main {{ padding: 28px 36px; }}
    h2 {{
      font-size: 17px;
      color: #0B1F3A;
      border-left: 4px solid #C5A059;
      padding-left: 10px;
      margin: 28px 0 14px 0;
    }}
    .kpi-grid {{
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 24px;
    }}
    .kpi {{
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-top: 3px solid #0B1F3A;
      border-radius: 8px;
      padding: 14px 16px;
    }}
    .kpi.accent {{ border-top-color: #C5A059; }}
    .kpi-label {{
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748b;
      font-weight: 600;
    }}
    .kpi-val {{
      font-size: 22px;
      font-weight: 700;
      color: #0B1F3A;
      margin: 4px 0;
    }}
    .kpi-sub {{
      font-size: 12px;
      color: #475569;
    }}
    table {{
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
      margin-bottom: 18px;
    }}
    th {{
      background: #0B1F3A;
      color: #ffffff;
      text-align: left;
      padding: 9px 10px;
      font-weight: 600;
      font-size: 11.5px;
    }}
    td {{
      padding: 8px 10px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: middle;
    }}
    tr:nth-child(even) td {{ background: #f8fafc; }}
    .pill {{
      display: inline-block;
      background: #eef2ff;
      color: #1e3a8a;
      border: 1px solid #c7d2fe;
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 11px;
      margin: 1px 2px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }}
    .badge-major {{
      display: inline-block;
      background: #fef2f2;
      color: #991b1b;
      border: 1px solid #fecaca;
      padding: 2px 8px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 11px;
    }}
    .badge-minor {{
      display: inline-block;
      background: #fffbeb;
      color: #92400e;
      border: 1px solid #fde68a;
      padding: 2px 8px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 11px;
    }}
    .badge-new {{
      display: inline-block;
      background: #C5A059;
      color: #0B1F3A;
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      margin-left: 4px;
    }}
    .warn {{ color: #b91c1c; font-weight: 600; }}
    .gold-text {{ color: #9a7428; }}
    .callout {{
      background: #fffbeb;
      border: 1px solid #f3d9a4;
      border-left: 4px solid #C5A059;
      padding: 12px 16px;
      border-radius: 6px;
      font-size: 13px;
      margin-bottom: 20px;
    }}
    @media print {{
      body {{ background: #ffffff; padding: 0; }}
      .container {{ box-shadow: none; border: none; }}
    }}
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>Applying K-Means Clustering for Association Rule Mining in Aviation</h1>
      <p>Big Data Computing Executive Experiment Report &mdash; US DOT BTS-Style Flight Delay Analytics</p>
      <div class="meta-strip">
        <span><strong>Run ID:</strong> {html.escape(str(meta.get('run_id', 'latest')))}</span>
        <span><strong>Flights (N):</strong> {dataset.get('n_rows', 0):,}</span>
        <span><strong>Source:</strong> {html.escape(str(meta.get('source', 'synthetic')))}</span>
        <span><strong>Thresholds:</strong> min_sup={params.get('min_sup', 0.01):.3f}, min_conf={params.get('min_conf', 0.30):.2f}, min_lift={params.get('min_lift', 2.0):.2f}, max_len={params.get('max_len', 4)}</span>
        <span><strong>Generated:</strong> {html.escape(str(meta.get('timestamp', '')))}</span>
      </div>
    </header>
    <main>
      <div class="kpi-grid">
        <div class="kpi">
          <div class="kpi-label">Optimal K &amp; Silhouette</div>
          <div class="kpi-val">K = {clustering.get('k', 0)}</div>
          <div class="kpi-sub">Silhouette: {clustering.get('silhouette', 0):.4f} ({html.escape(str(clustering.get('k_mode', 'auto')))})</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Flight Delay Distribution</div>
          <div class="kpi-val">{dataset.get('on_time_pct', 0):.1f}% On-Time</div>
          <div class="kpi-sub">Minor: {dataset.get('minor_delay_pct', 0):.1f}% | Major: {dataset.get('major_delay_pct', 0):.1f}%</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Global Apriori Baseline</div>
          <div class="kpi-val">{g.get('total_rules', 0)} Rules</div>
          <div class="kpi-sub">Major: {g.get('major_rules', 0)} | Max Lift: {g.get('max_lift', 0):.2f}x | {g.get('runtime_s', 0):.3f}s</div>
        </div>
        <div class="kpi accent">
          <div class="kpi-label">Cluster-Wise Apriori</div>
          <div class="kpi-val">{cw.get('total_rules', 0)} Rules</div>
          <div class="kpi-sub">New Uncovered: {cw.get('new_rules_count', 0)} | Max Lift: {cw.get('max_lift', 0):.2f}x | {cw.get('runtime_s', 0):.3f}s</div>
        </div>
      </div>

      <div class="callout">
        <strong>Key Finding:</strong> Partitioning {dataset.get('n_rows', 0):,} flights into <strong>{clustering.get('k', 0)}</strong> operational K-Means regimes enabled Cluster-wise Apriori to uncover <strong>{cw.get('new_rules_count', 0)}</strong> hidden rules missed by Global Apriori ({cw.get('unique_new_rules_count', 0)} unique rule patterns), achieving up to <strong>{cw.get('max_lift', 0):.2f}x</strong> lift.
      </div>

      <h2>1. K-Means Operational Cluster Profiles</h2>
      <table>
        <thead>
          <tr>
            <th>Cluster</th>
            <th>Volume</th>
            <th>Distance</th>
            <th>Hour</th>
            <th>Taxi-Out</th>
            <th>Weather</th>
            <th>Congestion</th>
            <th>Prior Delay</th>
            <th>Dep Delay</th>
            <th>Major &gt;60m</th>
            <th>Cancel</th>
          </tr>
        </thead>
        <tbody>
          {profile_rows}
        </tbody>
      </table>

      <h2>2. Per-Cluster Apriori Performance Breakdown</h2>
      <table>
        <thead>
          <tr>
            <th>Cluster</th>
            <th>Flights</th>
            <th>Frequent Itemsets</th>
            <th>Total Rules</th>
            <th>Major Rules</th>
            <th>Minor Rules</th>
            <th>New vs Global</th>
            <th>Mean Lift</th>
            <th>Max Lift</th>
            <th>Runtime</th>
          </tr>
        </thead>
        <tbody>
          {per_cluster_rows}
        </tbody>
      </table>

      <h2>3. Newly Discovered Cluster-Wise Rules (Missed Globally)</h2>
      <table>
        <thead>
          <tr>
            <th>Cluster</th>
            <th>Antecedent Conditions</th>
            <th>Consequent</th>
            <th>Support</th>
            <th>Confidence</th>
            <th>Lift</th>
          </tr>
        </thead>
        <tbody>
          {_rule_rows(new_rules, show_cluster=True)}
        </tbody>
      </table>

      <h2>4. Top Cluster-Wise Association Rules (Ranked by Lift &times; Confidence)</h2>
      <table>
        <thead>
          <tr>
            <th>Cluster</th>
            <th>Antecedent Conditions</th>
            <th>Consequent</th>
            <th>Support</th>
            <th>Confidence</th>
            <th>Lift</th>
          </tr>
        </thead>
        <tbody>
          {_rule_rows(top_cluster, show_cluster=True)}
        </tbody>
      </table>

      <h2>5. Global Apriori Baseline Rules</h2>
      <table>
        <thead>
          <tr>
            <th>Antecedent Conditions</th>
            <th>Consequent</th>
            <th>Support</th>
            <th>Confidence</th>
            <th>Lift</th>
          </tr>
        </thead>
        <tbody>
          {_rule_rows(top_global, show_cluster=False)}
        </tbody>
      </table>
    </main>
  </div>
</body>
</html>"""
