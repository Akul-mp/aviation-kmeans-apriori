import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Database, Layers, Sliders, Sparkles, ShieldCheck } from "lucide-react";
import { Section } from "../ui/Section";

gsap.registerPlugin(ScrollTrigger);

const STORY_STAGES = [
  {
    id: 0,
    tag: "01 · Ingestion",
    title: "Data",
    description:
      "Simulate up to 300,000 US DOT BTS-style flight departures—or upload your own CSV—capturing weather, hub congestion, taxi times, and prior delays.",
    icon: Database,
  },
  {
    id: 1,
    tag: "02 · Segmentation",
    title: "Flight Groups",
    description:
      "StandardScaler + K-Means automatically groups flights into distinct operating regimes (calm morning hops, peak hubs, long-haul, or severe storms).",
    icon: Layers,
  },
  {
    id: 2,
    tag: "03 · Discretization",
    title: "Feature Bands",
    description:
      "Continuous flight telemetry is mapped into 11 clean operational bands—TimeBand, Weather=Severe, Congestion=High, TaxiOut=VeryLong, and Delay.",
    icon: Sliders,
  },
  {
    id: 3,
    tag: "04 · Discovery",
    title: "Pattern Mining",
    description:
      "Our custom NumPy bit-packed bitwise-AND Apriori engine mines each flight group independently, surfacing rules that whole-dataset mining dilutes.",
    icon: Sparkles,
  },
  {
    id: 4,
    tag: "05 · Action",
    title: "Insights",
    description:
      "Inspect high-lift rules in the Explorer or test single departures live in the Flight Risk Simulator before wheels leave the gate.",
    icon: ShieldCheck,
  },
];

function StageVisual({ active }: { active: number }) {
  return (
    <div className="relative h-80 sm:h-96 rounded-card border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-surface-dark p-6 flex flex-col justify-between overflow-hidden shadow-xl">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="font-mono">{STORY_STAGES[active].tag}</span>
        <span>Stage {active + 1} / 5</span>
      </div>

      {/* Morphing Center Graphic */}
      <div className="my-auto flex items-center justify-center">
        {active === 0 && (
          <div className="w-full max-w-xs space-y-2.5">
            {["AL6 · Hub #2 · Weather 7.8 · Delay +68m", "AL3 · Reg #11 · Weather 1.2 · On-Time", "AL8 · Hub #0 · Prior 55m · Delay +49m"].map(
              (row, i) => (
                <div
                  key={row}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-xs font-mono text-slate-700 dark:text-slate-300"
                  style={{ opacity: 1 - i * 0.15 }}
                >
                  {row}
                </div>
              )
            )}
          </div>
        )}

        {active === 1 && (
          <svg viewBox="0 0 260 150" className="w-full max-w-xs h-auto">
            {[
              { cx: 55, cy: 55, r: 22, c: "#38BDF8" },
              { cx: 140, cy: 48, r: 18, c: "#22D3EE" },
              { cx: 105, cy: 105, r: 20, c: "#2DD4BF" },
              { cx: 200, cy: 96, r: 24, c: "#FB7185" },
            ].map((g, i) => (
              <g key={i}>
                <circle cx={g.cx} cy={g.cy} r={g.r} fill={g.c} fillOpacity="0.22" stroke={g.c} strokeWidth="1.5" />
                <circle cx={g.cx - 5} cy={g.cy - 4} r="3" fill={g.c} />
                <circle cx={g.cx + 6} cy={g.cy + 4} r="3" fill={g.c} />
                <circle cx={g.cx + 2} cy={g.cy - 6} r="2.5" fill={g.c} />
              </g>
            ))}
          </svg>
        )}

        {active === 2 && (
          <div className="flex flex-wrap justify-center gap-2 max-w-xs">
            {[
              "Airport=Hub",
              "Weather=Severe",
              "Congestion=High",
              "TimeBand=Evening",
              "TaxiOut=VeryLong",
              "PriorDelay=Major",
            ].map((pill) => (
              <span
                key={pill}
                className="px-3 py-1.5 rounded-full text-xs font-mono bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-400/30"
              >
                {pill}
              </span>
            ))}
          </div>
        )}

        {active === 3 && (
          <div className="w-full max-w-xs space-y-3">
            <div className="text-xs font-semibold text-slate-400">
              Bitwise-AND Frequent Pattern Search
            </div>
            {[
              { label: "Global Baseline", pct: 44, val: "357 rules", color: "bg-slate-400" },
              { label: "Cluster-Wise", pct: 96, val: "802 rules", color: "bg-gradient-to-r from-sky-400 to-cyan-400" },
            ].map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">{bar.label}</span>
                  <span className="font-bold text-slate-900 dark:text-white">{bar.val}</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 dark:bg-white/[0.07] overflow-hidden">
                  <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${bar.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {active === 4 && (
          <div className="text-center space-y-2">
            <div className="inline-flex px-3 py-1 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30 text-xs font-bold">
              HIGH RISK · 78%
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Weather: Severe + Hub + Evening &rarr; Major Delay
            </div>
            <div className="text-xs text-slate-400">4.2x Lift &middot; Group 3</div>
          </div>
        )}
      </div>

      {/* Stage Dots */}
      <div className="flex items-center justify-center gap-2">
        {STORY_STAGES.map((s) => (
          <span
            key={s.id}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              s.id === active ? "w-8 bg-sky-400" : "w-2 bg-slate-300 dark:bg-white/15"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function HowItWorksStory() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>(".story-step");
      items.forEach((el, idx) => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 58%",
          end: "bottom 42%",
          onEnter: () => setActiveStage(idx),
          onEnterBack: () => setActiveStage(idx),
        });
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <Section id="how-it-works">
      <div className="mb-14 max-w-2xl">
        <span className="text-xs font-semibold uppercase tracking-widest text-sky-500">
          How It Works
        </span>
        <h2 className="mt-2 font-display font-semibold text-3xl sm:text-5xl text-slate-900 dark:text-white tracking-tight">
          Five stages from raw departures to clear foresight.
        </h2>
      </div>

      <div ref={containerRef} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Scroll Steps */}
        <div className="lg:col-span-6 space-y-6">
          {STORY_STAGES.map((st, idx) => {
            const Icon = st.icon;
            const isActive = activeStage === idx;
            return (
              <div
                key={st.id}
                onClick={() => setActiveStage(idx)}
                className={`story-step cursor-pointer p-6 rounded-card border transition-all duration-300 ${
                  isActive
                    ? "bg-white dark:bg-surface-dark border-sky-400/50 shadow-lg"
                    : "bg-transparent border-slate-200/70 dark:border-white/[0.06] opacity-60 hover:opacity-90"
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      isActive
                        ? "bg-sky-500/15 text-sky-400"
                        : "bg-slate-100 dark:bg-white/[0.05] text-slate-400"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-mono text-sky-500">{st.tag}</span>
                </div>
                <h3 className="text-xl font-display font-semibold text-slate-900 dark:text-white">
                  {st.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {st.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Right: Sticky Morphing Visual */}
        <div className="lg:col-span-6 lg:sticky lg:top-28">
          <StageVisual active={activeStage} />
        </div>
      </div>
    </Section>
  );
}
