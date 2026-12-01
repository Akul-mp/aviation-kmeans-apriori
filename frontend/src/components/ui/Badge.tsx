import React from "react";
import { getClusterColor } from "../../theme/tokens";

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "sky" | "emerald" | "amber" | "rose";
  className?: string;
}) {
  const tones = {
    neutral:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-white/[0.06] dark:text-slate-300 dark:border-white/10",
    sky: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/30",
    emerald:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/30",
    amber:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30",
    rose: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/30",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function AntecedentPill({ text }: { text: string }) {
  const [attr, val] = text.split("=");
  const isWarning =
    val === "Severe" ||
    val === "High" ||
    val === "VeryLong" ||
    (attr === "PriorDelay" && val === "Major");

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium mr-1.5 mb-1 border ${
        isWarning
          ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30"
          : "bg-slate-100 text-slate-700 border-slate-200 dark:bg-white/[0.06] dark:text-slate-300 dark:border-white/10"
      }`}
    >
      <span className="text-slate-400 dark:text-slate-500 mr-1">{attr}:</span>
      <span>{val}</span>
    </span>
  );
}

export function ConsequentBadge({ consequent }: { consequent: string }) {
  const isMajor = consequent === "Delay=Major";
  return (
    <Badge tone={isMajor ? "rose" : "amber"}>
      {isMajor ? "Major Delay (>60m)" : "Minor Delay (15–60m)"}
    </Badge>
  );
}

export function ClusterBadge({
  cluster,
  label,
}: {
  cluster: number | null | undefined;
  label?: string;
}) {
  if (cluster === null || cluster === undefined) {
    return <Badge tone="neutral">Global</Badge>;
  }
  const color = getClusterColor(cluster);
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white dark:bg-white/[0.06] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10 whitespace-nowrap">
      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
      <span>Group {cluster}</span>
      {label && <span className="text-slate-400 font-normal hidden sm:inline">&middot; {label}</span>}
    </span>
  );
}

export function LiftBadge({ lift }: { lift: number }) {
  const tone = lift >= 5 ? "rose" : lift >= 3 ? "amber" : "sky";
  return (
    <Badge tone={tone} className="tabular-nums">
      {Number(lift).toFixed(2)}x lift
    </Badge>
  );
}

export function NewRuleBadge() {
  return <Badge tone="sky">Hidden Pattern</Badge>;
}
