import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ScatterChart, GitCompareArrows, TableProperties, PlaneTakeoff, ArrowUpRight } from "lucide-react";
import { Card } from "../ui/Card";
import { Section } from "../ui/Section";

export function FeaturesBento() {
  return (
    <Section id="features">
      <div className="mb-12 max-w-2xl">
        <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
          Capabilities
        </span>
        <h2 className="mt-2 font-display font-semibold text-3xl sm:text-5xl text-slate-900 dark:text-white tracking-tight">
          Built for clarity at 100,000-flight scale.
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Card 1: Clustering (Wide) */}
        <Card interactive glow className="md:col-span-7 p-7 flex flex-col justify-between min-h-[270px]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center mb-4">
                <ScatterChart className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-display font-semibold text-slate-900 dark:text-white">
                K-Means Operational Clustering
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md">
                Automatic Silhouette selection across k = 2..8 separates calm routes, hub rush hours,
                and severe weather disruptions in 2D PCA space.
              </p>
            </div>
            <Link
              to="/app/clustering"
              className="p-2 rounded-full border border-slate-200 dark:border-white/10 text-slate-500 hover:text-sky-400"
              aria-label="Open Clustering"
            >
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Looping micro-animation */}
          <div className="mt-6 flex items-center gap-3">
            {[
              { color: "bg-sky-400", label: "Peak Hubs" },
              { color: "bg-cyan-400", label: "Nominal" },
              { color: "bg-teal-400", label: "Long-Haul" },
              { color: "bg-rose-400", label: "Storm Impact" },
            ].map((dot, idx) => (
              <motion.div
                key={dot.label}
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 2.6, repeat: Infinity, delay: idx * 0.35 }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-white/[0.05] text-[11px] font-medium text-slate-700 dark:text-slate-300"
              >
                <span className={`w-2 h-2 rounded-full ${dot.color}`} />
                <span>{dot.label}</span>
              </motion.div>
            ))}
          </div>
        </Card>

        {/* Card 2: Global vs Cluster-wise */}
        <Card interactive glow className="md:col-span-5 p-7 flex flex-col justify-between min-h-[270px]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center mb-4">
                <GitCompareArrows className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-display font-semibold text-slate-900 dark:text-white">
                Global vs. Cluster-Wise
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Benchmark how stratified mining uncovers 10x+ more major-delay patterns than global Apriori.
              </p>
            </div>
            <Link
              to="/app/comparison"
              className="p-2 rounded-full border border-slate-200 dark:border-white/10 text-slate-500 hover:text-cyan-400"
              aria-label="Open Comparison"
            >
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-6 flex items-end gap-2 h-14">
            {[35, 58, 42, 85, 68, 96].map((h, i) => (
              <motion.div
                key={i}
                animate={{ height: [`${h * 0.7}%`, `${h}%`, `${h * 0.7}%`] }}
                transition={{ duration: 3, repeat: Infinity, delay: i * 0.2 }}
                className={`flex-1 rounded-t-lg ${
                  i % 2 === 0 ? "bg-slate-300 dark:bg-white/15" : "bg-gradient-to-t from-sky-500 to-cyan-300"
                }`}
              />
            ))}
          </div>
        </Card>

        {/* Card 3: Rules Explorer */}
        <Card interactive glow className="md:col-span-5 p-7 flex flex-col justify-between min-h-[260px]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center mb-4">
                <TableProperties className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-display font-semibold text-slate-900 dark:text-white">
                Rules Explorer
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Filter hidden patterns missed globally, search by weather or hub triggers, and sort by lift.
              </p>
            </div>
            <Link
              to="/app/rules"
              className="p-2 rounded-full border border-slate-200 dark:border-white/10 text-slate-500 hover:text-amber-400"
              aria-label="Open Rules Explorer"
            >
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {["3.8x Lift", "84% Conf", "Hidden Pattern"].map((b) => (
              <span
                key={b}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-500 dark:text-amber-300 border border-amber-400/25"
              >
                {b}
              </span>
            ))}
          </div>
        </Card>

        {/* Card 4: Risk Simulator (Wide) */}
        <Card interactive glow className="md:col-span-7 p-7 flex flex-col justify-between min-h-[260px]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mb-4">
                <PlaneTakeoff className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-display font-semibold text-slate-900 dark:text-white">
                Live Flight Risk Simulator
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md">
                Configure any departure and receive real-time cluster assignment, risk percentage,
                and the exact association rules explaining why.
              </p>
            </div>
            <Link
              to="/app/simulator"
              className="p-2 rounded-full border border-slate-200 dark:border-white/10 text-slate-500 hover:text-emerald-400"
              aria-label="Open Simulator"
            >
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-6 h-2 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
            <motion.div
              animate={{ width: ["28%", "78%", "45%", "78%"] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500"
            />
          </div>
        </Card>
      </div>
    </Section>
  );
}
