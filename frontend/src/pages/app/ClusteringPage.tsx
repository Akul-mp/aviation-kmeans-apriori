import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  BarChart,
  Bar,
  LineChart,
  Line,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Card, ChartCard } from "../../components/ui/Card";
import { SectionHeader } from "../../components/ui/Section";
import { ClusterBadge } from "../../components/ui/Badge";
import { Tabs } from "../../components/ui/Tabs";
import { ChartTooltip } from "../../components/ui/ChartTooltip";
import { getClusterColor } from "../../theme/tokens";

function heatCellStyle(norm: number) {
  const r = Math.round(224 - norm * (224 - 2));
  const g = Math.round(242 - norm * (242 - 132));
  const b = Math.round(254 - norm * (254 - 199));
  return {
    backgroundColor: `rgb(${r}, ${g}, ${b})`,
    color: norm >= 0.55 ? "#FFFFFF" : "#0F172A",
  };
}

export function ClusteringPage() {
  const { results } = useApp();
  const [evalMode, setEvalMode] = useState<"silhouette" | "elbow">("silhouette");
  const [showHeatmap, setShowHeatmap] = useState(false);

  const clustering = results?.clustering;
  const clusterIds = useMemo(
    () => (clustering?.profiles || []).map((p) => p.cluster),
    [clustering?.profiles]
  );

  const [visibleClusters, setVisibleClusters] = useState<Set<number>>(
    () => new Set(clusterIds)
  );

  const activeSet = useMemo(() => {
    const valid = new Set([...visibleClusters].filter((c) => clusterIds.includes(c)));
    return valid.size > 0 ? valid : new Set(clusterIds);
  }, [visibleClusters, clusterIds]);

  if (!clustering) return null;

  const toggleCluster = (cid: number) => {
    setVisibleClusters((prev) => {
      const next = new Set(prev);
      if (next.has(cid)) {
        if (next.size > 1) next.delete(cid);
      } else {
        next.add(cid);
      }
      return next;
    });
  };

  const pointsByCluster: Record<number, typeof clustering.pca_points> = {};
  for (const cid of clusterIds) pointsByCluster[cid] = [];
  for (const pt of clustering.pca_points || []) {
    if (pointsByCluster[pt.cluster]) pointsByCluster[pt.cluster].push(pt);
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Flight Groups"
        subtitle={`K-Means clusters · ${clustering.k} operational regimes · Silhouette score ${clustering.silhouette.toFixed(3)}`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <ChartCard
          title="2D PCA Cluster Map"
          subtitle="2,000 sampled flights · Click pills to toggle groups"
          className="lg:col-span-7"
          right={
            <div className="flex flex-wrap gap-1.5">
              {clustering.profiles.map((p) => {
                const active = activeSet.has(p.cluster);
                return (
                  <button
                    key={p.cluster}
                    onClick={() => toggleCluster(p.cluster)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all flex items-center gap-1.5 ${
                      active
                        ? "bg-white dark:bg-white/[0.08] border-slate-300 dark:border-white/20 text-slate-900 dark:text-white"
                        : "opacity-45 border-slate-200 dark:border-white/10 text-slate-400"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: getClusterColor(p.cluster) }}
                    />
                    <span>G{p.cluster}</span>
                  </button>
                );
              })}
            </div>
          }
        >
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis type="number" dataKey="x" name="PC1" tick={{ fontSize: 11, fill: "#94A3B8" }} />
                <YAxis type="number" dataKey="y" name="PC2" tick={{ fontSize: 11, fill: "#94A3B8" }} />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload;
                    return (
                      <div className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border border-slate-200 dark:border-white/15 rounded-xl shadow-2xl p-3 text-xs text-slate-900 dark:text-white space-y-1">
                        <div className="font-semibold flex justify-between gap-4">
                          <span>Group {pt.cluster}</span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {pt.carrier} &middot; {pt.hub ? "Hub" : "Regional"}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-slate-600 dark:text-slate-300 tabular-nums">
                          <span>Weather: {pt.weather}</span>
                          <span>Congestion: {pt.congestion}</span>
                          <span>Prior: {pt.prior_delay}m</span>
                          <span className="text-rose-600 dark:text-rose-400 font-semibold">
                            Delay: {pt.dep_delay}m
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                {clusterIds
                  .filter((cid) => activeSet.has(cid))
                  .map((cid) => (
                    <Scatter
                      key={cid}
                      name={`Group ${cid}`}
                      data={pointsByCluster[cid]}
                      fill={getClusterColor(cid)}
                      fillOpacity={0.7}
                    />
                  ))}
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title={evalMode === "silhouette" ? "Silhouette Score (k=2..8)" : "Elbow Curve (Inertia)"}
          subtitle={
            evalMode === "silhouette"
              ? "Higher score means cleaner group separation"
              : "Lower inertia means tighter clusters"
          }
          className="lg:col-span-5"
          right={
            <Tabs
              layoutId="cluster-eval-mode"
              value={evalMode}
              onChange={setEvalMode}
              options={[
                { id: "silhouette", label: "Silhouette" },
                { id: "elbow", label: "Elbow" },
              ]}
            />
          }
        >
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              {evalMode === "silhouette" ? (
                <BarChart data={clustering.eval_curve} margin={{ top: 10, right: 10, left: -12, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="k" tick={{ fontSize: 12, fill: "#94A3B8" }} tickFormatter={(v) => `k=${v}`} />
                  <YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} />
                  <Tooltip
                    content={({ active, payload, label }) => (
                      <ChartTooltip
                        active={active}
                        payload={payload as never}
                        label={label}
                        titleFormatter={(k) => `Flight groups: k = ${k}`}
                        valueFormatter={(v) => Number(v).toFixed(4)}
                      />
                    )}
                  />
                  <Bar dataKey="silhouette" radius={[8, 8, 0, 0]}>
                    {clustering.eval_curve.map((entry) => (
                      <Cell
                        key={entry.k}
                        fill={entry.k === clustering.k ? "#38BDF8" : "#475569"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <LineChart data={clustering.eval_curve} margin={{ top: 10, right: 15, left: -5, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="k" tick={{ fontSize: 12, fill: "#94A3B8" }} tickFormatter={(v) => `k=${v}`} />
                  <YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} tickFormatter={(v) => `${v.toFixed(1)}M`} />
                  <Tooltip
                    content={({ active, payload, label }) => (
                      <ChartTooltip
                        active={active}
                        payload={payload as never}
                        label={label}
                        titleFormatter={(k) => `Flight groups: k = ${k}`}
                        valueFormatter={(v) => `${Number(v).toFixed(3)}M`}
                      />
                    )}
                  />
                  <Line
                    type="monotone"
                    dataKey="inertia_millions"
                    stroke="#38BDF8"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#38BDF8" }}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Cluster Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {clustering.profiles.map((p) => {
          const color = getClusterColor(p.cluster);
          const isHighRisk = p.major >= 15;
          return (
            <Card key={p.cluster} interactive glow className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <ClusterBadge cluster={p.cluster} />
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white mt-2">
                    {p.label}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {p.n.toLocaleString()} flights ({p.pct.toFixed(1)}%)
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                    isHighRisk
                      ? "bg-rose-500/15 text-rose-400"
                      : "bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {p.major.toFixed(1)}% major
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Mean Delay</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {p.delay.toFixed(1)} min
                  </span>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>Weather {p.weather.toFixed(1)}/10</span>
                    <span>Cong {p.cong.toFixed(2)}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, (p.weather / 10) * 100)}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Expandable Feature Heatmap */}
      <Card className="p-5">
        <button
          type="button"
          onClick={() => setShowHeatmap((v) => !v)}
          className="w-full flex items-center justify-between text-left"
        >
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Feature Intensity Matrix
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Expand to compare raw mean values and normalized intensity across groups
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-semibold text-slate-700 dark:text-slate-200">
            <span>{showHeatmap ? "Hide" : "Expand"}</span>
            {showHeatmap ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </span>
        </button>

        {showHeatmap && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-white/[0.06] overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="text-slate-400 border-b border-slate-200 dark:border-white/[0.08]">
                  <th className="text-left px-3 py-2 font-semibold">Feature</th>
                  {clustering.profiles.map((p) => (
                    <th key={p.cluster} className="text-center px-3 py-2 font-semibold">
                      Group {p.cluster}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {clustering.heatmap.map((row) => (
                  <tr key={row.feature} className="border-b border-slate-100 dark:border-white/[0.05]">
                    <td className="px-3 py-2.5 font-medium text-slate-700 dark:text-slate-200">
                      {row.label}
                    </td>
                    {row.cells.map((cell) => (
                      <td
                        key={cell.cluster}
                        className="px-3 py-2.5 text-center font-semibold tabular-nums border-l border-white dark:border-slate-900"
                        style={heatCellStyle(cell.norm)}
                      >
                        {row.feature === "major" ? `${cell.raw.toFixed(1)}%` : cell.raw.toFixed(2)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
