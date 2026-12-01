import React, { useEffect, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import { Section } from "../ui/Section";

function CountUp({
  target,
  decimals = 0,
  suffix = "",
}: {
  target: number;
  decimals?: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [val, setVal] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const duration = 1200;
          const start = performance.now();
          const tick = (now: number) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            setVal(target * eased);
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target]);

  return (
    <span ref={ref} className="tabular-nums">
      {decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString()}
      {suffix}
    </span>
  );
}

export function AnimatedCounters() {
  const { results } = useApp();

  const flights = results?.dataset.n_rows ?? 100000;
  const rules = results?.apriori.cluster_wise.total_rules ?? 802;
  const hidden = results?.apriori.cluster_wise.new_rules_count ?? 485;
  const runtime = results?.meta.total_runtime_s ?? 3.5;

  const stats = [
    { label: "Flights Analysed", target: flights, decimals: 0, suffix: "+" },
    { label: "Rules Discovered", target: rules, decimals: 0, suffix: "" },
    { label: "Hidden Patterns Found", target: hidden, decimals: 0, suffix: "" },
    { label: "Pipeline Runtime", target: runtime, decimals: 1, suffix: "s" },
  ];

  return (
    <Section className="py-14 sm:py-20 border-b border-slate-200/70 dark:border-white/[0.06]">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
        {stats.map((s) => (
          <div key={s.label} className="space-y-2">
            <div className="font-display font-semibold text-4xl sm:text-5xl text-slate-900 dark:text-white">
              <CountUp target={s.target} decimals={s.decimals} suffix={s.suffix} />
            </div>
            <div className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
              {s.label}
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
