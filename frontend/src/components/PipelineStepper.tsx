import React from "react";
import { Database, Layers, Sliders, Sparkles, ShieldCheck, Check, Loader2 } from "lucide-react";

const STAGES = [
  { id: 1, title: "Data", subtitle: "Simulate or upload CSV", icon: Database },
  { id: 2, title: "Flight Groups", subtitle: "K-Means clustering", icon: Layers },
  { id: 3, title: "Feature Bands", subtitle: "Discretize metrics", icon: Sliders },
  { id: 4, title: "Pattern Mining", subtitle: "Cluster-wise Apriori", icon: Sparkles },
  { id: 5, title: "Insights", subtitle: "Actionable delay rules", icon: ShieldCheck },
];

export function PipelineStepper({
  activeStage = 5,
  isRunning = false,
}: {
  activeStage?: number;
  isRunning?: boolean;
}) {
  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="flex items-center justify-between min-w-[600px] gap-2">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const isCompleted = !isRunning || stage.id < activeStage;
          const isCurrent = isRunning && stage.id === activeStage;

          return (
            <React.Fragment key={stage.id}>
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-all ${
                    isCurrent
                      ? "bg-sky-500 text-slate-950 border-sky-400 shadow-lg shadow-sky-500/25"
                      : isCompleted
                      ? "bg-sky-500/10 text-sky-500 dark:text-sky-400 border-sky-500/25"
                      : "bg-slate-100 dark:bg-white/[0.04] text-slate-400 border-slate-200 dark:border-white/10"
                  }`}
                >
                  {isCurrent ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isRunning && isCompleted ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {stage.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {stage.subtitle}
                  </div>
                </div>
              </div>

              {idx < STAGES.length - 1 && (
                <div
                  className={`h-0.5 w-6 sm:w-10 rounded-full shrink-0 transition-colors ${
                    !isRunning || stage.id < activeStage
                      ? "bg-gradient-to-r from-sky-400 to-cyan-400"
                      : "bg-slate-200 dark:bg-white/10"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
