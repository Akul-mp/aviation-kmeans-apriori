import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Lightbulb, ChevronDown, ChevronUp } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Card, ChartCard } from "../../components/ui/Card";
import { SectionHeader } from "../../components/ui/Section";
import { ChartTooltip } from "../../components/ui/ChartTooltip";

export function ComparisonPage() {
  const { results } = useApp();
  const [showMajorDetails, setShowMajorDetails] = useState(false);

  const apriori = results?.apriori;
  const clustering = results?.clustering;

  const perClusterData = useMemo(() => {
    if (!apriori || !clustering) return [];
    const profileMap: Record<number, string> = {};
    for (const p of clustering.profiles) profileMap[p.cluster] = p.label;
    return apriori.per_cluster.map((pc) => ({
      name: `Group ${pc.cluster}`,
      fullLabel: `Group ${pc.cluster}: ${profileMap[pc.cluster] || ""}`,
      totalRules: pc.total_rules,
      newRules: pc.new_rules,
      maxLift: pc.max_lift,
    }));
  }, [apriori, clustering]);

  const topMajorComparison = useMemo(() => {
    if (!apriori) return [];
    return (apriori.cluster_rules || [])
      .filter((r) => r.consequent === "Delay=Major")
      .slice(0, 6)
      .map((r) => ({
        label: `[G${r.cluster}] ${r.antecedents.slice(0, 2).join(" + ")}`,
        fullAntecedent: r.antecedents.join(" AND "),
        confidencePct: Number((r.confidence * 100).toFixed(1)),
      }));
  }, [apriori]);

  if (!results || !apriori || !clustering) return null;

  const g = apriori.global;
  const cw = apriori.cluster_wise;
  const summaryBarData = [
    { metric: "Total Rules", Global: g.total_rules, ClusterWise: cw.total_rules },
    { metric: "Major Delay Rules", Global: g.major_rules, ClusterWise: cw.major_rules },
    { metric: "Minor Delay Rules", Global: g.minor_rules, ClusterWise: cw.minor_rules },
  ];

  const majorFactor =
    g.major_rules > 0 ? `${(cw.major_rules / g.major_rules).toFixed(1)}x` : `${cw.major_rules}`;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Global vs. Cluster-Wise Mining"
        subtitle="Why stratifying flights into K-Means groups uncovers patterns hidden in global averages"
      />

      {/* Plain-English Takeaway */}
      <Card className="p-5 sm:p-6 bg-sky-500/10 border-sky-400/25">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              What This Means
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Running Apriori on all {results.dataset.n_rows.toLocaleString()} flights together found
              only <strong>{g.major_rules}</strong> major-delay rules. Grouping flights first
              uncovered{" "}
              <strong className="text-sky-500">{cw.new_rules_count} hidden patterns</strong> and{" "}
              <strong className="text-sky-500">{majorFactor} more major-delay triggers</strong> with
              up to <strong>{(cw.max_conf * 100).toFixed(0)}%</strong> confidence.
            </p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Rule Counts Comparison"
          subtitle="Identical min support, confidence, and lift applied to both"
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summaryBarData} margin={{ top: 10, right: 15, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="metric" tick={{ fontSize: 12, fill: "#94A3B8" }} />
                <YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} />
                <Tooltip
                  content={({ active, payload, label }) => (
                    <ChartTooltip active={active} payload={payload as never} label={label} />
                  )}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Global" name="Global Apriori" fill="#64748B" radius={[8, 8, 0, 0]} />
                <Bar
                  dataKey="ClusterWise"
                  name="Cluster-Wise Apriori"
                  fill="#38BDF8"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Rules & Peak Lift per Group"
          subtitle="Hidden rules (sky) vs peak lift multiplier (rose)"
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={perClusterData} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#94A3B8" }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "#94A3B8" }} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: "#94A3B8" }}
                  tickFormatter={(v) => `${v}x`}
                />
                <Tooltip
                  content={({ active, payload, label }) => (
                    <ChartTooltip
                      active={active}
                      payload={payload as never}
                      label={label}
                      titleFormatter={(_lbl, pl) =>
                        String((pl?.[0]?.payload as { fullLabel?: string })?.fullLabel || "")
                      }
                    />
                  )}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  yAxisId="left"
                  dataKey="totalRules"
                  name="Total Group Rules"
                  fill="#475569"
                  radius={[8, 8, 0, 0]}
                />
                <Bar
                  yAxisId="left"
                  dataKey="newRules"
                  name="Hidden Rules"
                  fill="#38BDF8"
                  radius={[8, 8, 0, 0]}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="maxLift"
                  name="Max Lift (x)"
                  stroke="#FB7185"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#FB7185" }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Expandable Top Major-Delay Rules */}
      <Card className="p-5">
        <button
          type="button"
          onClick={() => setShowMajorDetails((v) => !v)}
          className="w-full flex items-center justify-between text-left"
        >
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Strongest Major-Delay Triggers
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Runtime: Global {g.runtime_s.toFixed(2)}s vs. Cluster-Wise {cw.runtime_s.toFixed(2)}s
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-semibold text-slate-700 dark:text-slate-200">
            <span>{showMajorDetails ? "Hide" : "Expand"}</span>
            {showMajorDetails ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </span>
        </button>

        {showMajorDetails && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-white/[0.06]">
            {topMajorComparison.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No Major-delay rules matched current thresholds.
              </div>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topMajorComparison}
                    layout="vertical"
                    margin={{ top: 5, right: 25, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: "#94A3B8" }}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={210}
                      tick={{ fontSize: 11, fill: "#94A3B8" }}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => (
                        <ChartTooltip
                          active={active}
                          payload={payload as never}
                          label={label}
                          titleFormatter={(_lbl, pl) =>
                            String(
                              (pl?.[0]?.payload as { fullAntecedent?: string })?.fullAntecedent || ""
                            )
                          }
                          valueFormatter={(v) => `${v}%`}
                        />
                      )}
                    />
                    <Bar
                      dataKey="confidencePct"
                      name="Confidence (%)"
                      fill="#38BDF8"
                      radius={[0, 8, 8, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
