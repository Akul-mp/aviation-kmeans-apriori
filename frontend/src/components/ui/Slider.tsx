import React from "react";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  formatValue?: (val: number) => string;
  helperText?: string;
  onChange: (val: number) => void;
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  formatValue,
  helperText,
  onChange,
}: SliderProps) {
  const display = formatValue ? formatValue(value) : String(value);
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          {label}
        </label>
        <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300 text-xs font-mono font-semibold tabular-nums">
          {display}
        </span>
      </div>
      <div className="relative flex items-center">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-slate-200 dark:bg-white/10 accent-sky-400"
          style={{
            background: `linear-gradient(to right, #38BDF8 0%, #22D3EE ${pct}%, rgba(148,163,184,0.22) ${pct}%, rgba(148,163,184,0.22) 100%)`,
          }}
        />
      </div>
      {helperText && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {helperText}
        </p>
      )}
    </div>
  );
}
