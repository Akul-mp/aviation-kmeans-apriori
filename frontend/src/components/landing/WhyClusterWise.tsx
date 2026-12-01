import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { useApp } from "../../context/AppContext";
import { Card } from "../ui/Card";
import { Section } from "../ui/Section";
import { ChartTooltip } from "../ui/ChartTooltip";

export function WhyClusterWise() {
  const { results } = useApp();
  const g = results?.apriori.global;
  const cw = results?.apriori.cluster_wise;

  const data = [
    {
      metric: "Total Rules",
      Global: g?.total_rules ?? 357,
      ClusterWise: cw?.total_rules ?? 802,
    },
    {
      metric: "Major Delay Rules",
      Global: g?.major_rules ?? 23,
      ClusterWise: cw?.major_rules ?? 251,
    },
    {
      metric: "Minor Delay Rules",
      Global: g?.minor_rules ?? 334,
      ClusterWise: cw?.minor_rules ?? 551,
    },
  ];

  return (
    <Section className="border-t border-slate-200/70 dark:border-white/[0.06]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5 space-y-4">
          <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Why Cluster-Wise Mining?
          </span>
          <h2 className="font-display font-semibold text-3xl sm:text-4xl text-slate-900 dark:text-white tracking-tight">
            Global averages hide storm &amp; hub edge cases.
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Because ~70% of flights depart on time, global Apriori suppresses rare severe-weather
            combinations below support thresholds. Stratifying into K-Means operational groups
            first uncovered{" "}
            <strong className="text-sky-500">{cw?.new_rules_count ?? 485} hidden rules</strong>{" "}
            and multiplied major-delay pattern coverage.
          </p>
        </div>

        <div className="lg:col-span-7">
          <Card className="p-6">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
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
          </Card>
        </div>
      </div>
    </Section>
  );
}
