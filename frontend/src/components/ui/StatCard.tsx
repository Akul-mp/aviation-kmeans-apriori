import React, { useState } from "react";
import { ChevronDown, ChevronUp, type LucideIcon } from "lucide-react";
import { Card } from "./Card";

interface StatDetail {
  label: string;
  value: string | number;
}

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  accent?: "sky" | "emerald" | "cyan" | "amber";
  details?: StatDetail[];
}

export function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  accent = "sky",
  details = [],
}: StatCardProps) {
  const [open, setOpen] = useState(false);

  const accents = {
    sky: "bg-sky-500/10 text-sky-500 dark:text-sky-400",
    emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    cyan: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
    amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  };

  return (
    <Card interactive glow className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-1.5 tabular-nums">
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accents[accent]}`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {details.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-white/[0.06]">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline"
          >
            <span>{open ? "Hide details" : "Details"}</span>
            {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          {open && (
            <div className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
              {details.map((d) => (
                <div key={d.label} className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 dark:text-slate-500">{d.label}</span>
                  <span className="font-semibold tabular-nums">{d.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
