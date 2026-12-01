import React from "react";

interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

export function ChartTooltip({
  active,
  payload,
  label,
  titleFormatter,
  valueFormatter,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
  titleFormatter?: (label: string | number | undefined, payload: TooltipPayloadItem[]) => string;
  valueFormatter?: (value: number | string | undefined, item: TooltipPayloadItem) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  const heading = titleFormatter
    ? titleFormatter(label, payload)
    : label !== undefined && label !== ""
    ? String(label)
    : undefined;

  return (
    <div className="rounded-xl bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border border-slate-200 dark:border-white/15 shadow-2xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 space-y-1.5 min-w-[140px]">
      {heading && (
        <div className="font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-white/10 pb-1">
          {heading}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((item, idx) => {
          const swatch =
            item.color ||
            (item.payload?.color as string | undefined) ||
            "#38BDF8";
          const formatted = valueFormatter
            ? valueFormatter(item.value, item)
            : String(item.value ?? "");
          return (
            <div key={idx} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: swatch }}
                />
                <span>{item.name}</span>
              </span>
              <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {formatted}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
