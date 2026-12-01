import React from "react";
import { useNavigate } from "react-router-dom";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { Layers, Clock, Globe, Sparkles, ArrowRight } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Card, ChartCard } from "../../components/ui/Card";
import { StatCard } from "../../components/ui/StatCard";
import { Button } from "../../components/ui/Button";
import { PipelineStepper } from "../../components/PipelineStepper";
import { ChartTooltip } from "../../components/ui/ChartTooltip";
import {
  AntecedentPill,
  ConsequentBadge,
  ClusterBadge,
  LiftBadge,
} from "../../components/ui/Badge";

export function OverviewPage() {
  const navigate = useNavigate();
  const { results } = useApp();

  if (!results) return null;

  const { meta, dataset, clustering, apriori } = results;
  const g = apriori.global;
  const cw = apriori.cluster_wise;
  const topRules = (apriori.top_cluster || []).slice(0, 5);

  const cancelPct = Number(dataset.cancel_pct || 0);
  const scaleNonCancel = Math.max(0, 100 - cancelPct) / 100;
  const donutData = [
    {
      name: "On-Time (≤14m)",
      value: Number((dataset.on_time_pct * scaleNonCancel).toFixed(2)),
      rawPct: dataset.on_time_pct,
      color: "#34D399",
    },
    {
      name: "Minor Delay (15–60m)",
      value: Number((dataset.minor_delay_pct * scaleNonCancel).toFixed(2)),
      rawPct: dataset.minor_delay_pct,
      color: "#FB923C",
    },
    {
      name: "Major Delay (>60m)",
      value: Number((dataset.major_delay_pct * scaleNonCancel).toFixed(2)),
      rawPct: dataset.major_delay_pct,
      color: "#FB7185",
    },
    {
      name: "Cancelled",
      value: Number(cancelPct.toFixed(2)),
      rawPct: cancelPct,
      color: "#64748B",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Calm Hero Summary */}
      <Card className="p-6 sm:p-7 bg-gradient-to-br from-sky-500/10 via-transparent to-cyan-500/10 border-sky-400/20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-500 dark:text-sky-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {dataset.n_rows.toLocaleString()} flights &middot; {meta.total_runtime_s.toFixed(2)}s
              </span>
            </span>
            <h2 className="font-display font-semibold text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
              Flight Delay Overview
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Grouping <strong>{dataset.n_rows.toLocaleString()}</strong> flights into{" "}
              <strong className="text-sky-500">{clustering.k} operational groups</strong> uncovered{" "}
              <strong className="text-sky-500">{cw.new_rules_count} hidden patterns</strong> missed by
              whole-dataset mining.
            </p>
          </div>

          <Button variant="primary" size="md" magnetic onClick={() => navigate("/app/simulator")}>
            <span>Test Simulator</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </Card>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Flight Groups"
          value={clustering.k}
          subtitle="K-Means clusters"
          icon={Layers}
          accent="sky"
          details={[
            { label: "Silhouette score", value: clustering.silhouette.toFixed(4) },
            { label: "Selection mode", value: clustering.k_mode },
            { label: "Optimal K", value: `K = ${clustering.optimal_k}` },
          ]}
        />

        <StatCard
          label="On-Time Rate"
          value={`${dataset.on_time_pct.toFixed(1)}%`}
          subtitle="Departures ≤14 min"
          icon={Clock}
          accent="emerald"
          details={[
            { label: "Minor delay", value: `${dataset.minor_delay_pct.toFixed(1)}%` },
            { label: "Major delay", value: `${dataset.major_delay_pct.toFixed(1)}%` },
            { label: "Cancelled", value: `${dataset.cancel_pct.toFixed(2)}%` },
          ]}
        />

        <StatCard
          label="Global Rules"
          value={g.total_rules.toLocaleString()}
          subtitle="Whole-dataset baseline"
          icon={Globe}
          accent="cyan"
          details={[
            { label: "Major rules", value: g.major_rules },
            { label: "Max lift", value: `${g.max_lift.toFixed(2)}x` },
            { label: "Runtime", value: `${g.runtime_s.toFixed(2)}s` },
          ]}
        />

        <StatCard
          label="Cluster Rules"
          value={cw.total_rules.toLocaleString()}
          subtitle={`+${cw.new_rules_count} hidden patterns`}
          icon={Sparkles}
          accent="amber"
          details={[
            { label: "Major rules", value: cw.major_rules },
            { label: "Max lift", value: `${cw.max_lift.toFixed(2)}x` },
            { label: "Runtime", value: `${cw.runtime_s.toFixed(2)}s` },
          ]}
        />
      </div>

      {/* Horizontal Pipeline Stepper */}
      <Card className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Pipeline Stages
          </h3>
          <span className="text-[11px] font-mono text-slate-400">{meta.run_id}</span>
        </div>
        <PipelineStepper activeStage={5} isRunning={false} />
      </Card>

      {/* Delay Donut + Top Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <ChartCard
          title="Delay Breakdown"
          subtitle="Share of On-Time, Minor, Major & Cancelled flights"
          className="lg:col-span-5"
        >
          <div className="h-56 relative">
            <div className="absolute inset-0 z-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {dataset.on_time_pct.toFixed(0)}%
              </span>
              <span className="text-[11px] text-slate-400">On-Time</span>
            </div>
            <ResponsiveContainer width="100%" height="100%" className="relative z-10">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={88}
                  paddingAngle={3}
                  stroke="none"
                >
                  {donutData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  wrapperStyle={{ zIndex: 40, pointerEvents: "none" }}
                  content={({ active, payload }) => (
                    <ChartTooltip
                      active={active}
                      payload={payload as never}
                      valueFormatter={(_val, item) => {
                        const raw = Number((item.payload as { rawPct?: number })?.rawPct ?? 0);
                        return `${raw.toFixed(2)}%`;
                      }}
                    />
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
            {donutData.map((d) => (
              <div key={d.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: d.color }}
                  />
                  <span className="truncate">{d.name.split(" ")[0]}</span>
                </span>
                <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {d.rawPct.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard
          title="Top Delay Rules"
          subtitle="Highest-impact patterns mined across flight groups"
          className="lg:col-span-7"
          right={
            <button
              onClick={() => navigate("/app/rules")}
              className="text-xs font-semibold text-sky-500 hover:underline"
            >
              View all &rarr;
            </button>
          }
        >
          {topRules.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No rules matched current thresholds. Adjust sliders in Advanced settings.
            </div>
          ) : (
            <div className="overflow-x-auto -mx-2">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-400 border-b border-slate-100 dark:border-white/[0.06]">
                    <th className="px-2 py-2 font-medium">Group</th>
                    <th className="px-2 py-2 font-medium">Conditions</th>
                    <th className="px-2 py-2 font-medium">Outcome</th>
                    <th className="px-2 py-2 font-medium text-right">Lift</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                  {topRules.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                      <td className="px-2 py-3 align-top">
                        <ClusterBadge cluster={r.cluster} />
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex flex-wrap">
                          {r.antecedents.map((a) => (
                            <AntecedentPill key={a} text={a} />
                          ))}
                        </div>
                      </td>
                      <td className="px-2 py-3 align-top">
                        <ConsequentBadge consequent={r.consequent} />
                      </td>
                      <td className="px-2 py-3 text-right align-top">
                        <LiftBadge lift={r.lift} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  );
}
