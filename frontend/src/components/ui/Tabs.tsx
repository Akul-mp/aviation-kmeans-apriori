import React from "react";
import { motion } from "framer-motion";

export interface TabOption<T extends string = string> {
  id: T;
  label: string;
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  layoutId = "segmented-pill",
  className = "",
}: {
  options: TabOption<T>[];
  value: T;
  onChange: (val: T) => void;
  layoutId?: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] ${className}`}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`relative px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              active
                ? "text-slate-900 dark:text-white"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-xl bg-white dark:bg-white/[0.12] shadow-sm"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
