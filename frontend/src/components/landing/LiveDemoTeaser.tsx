import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { api } from "../../api/client";
import type { PredictFlightResponse } from "../../types/analytics";
import { Card } from "../ui/Card";
import { Section } from "../ui/Section";
import { Tabs } from "../ui/Tabs";
import { Slider } from "../ui/Slider";
import { ClusterBadge, LiftBadge } from "../ui/Badge";
import { Button } from "../ui/Button";

const SCENARIOS = {
  calm: {
    label: "Clear Morning",
    hub: false,
    weather: 1.2,
    congestion: 0.75,
    prior_delay: 0,
    taxi_out: 11,
  },
  storm: {
    label: "Stormy Hub",
    hub: true,
    weather: 7.8,
    congestion: 2.55,
    prior_delay: 25,
    taxi_out: 34,
  },
  cascade: {
    label: "Late Cascade",
    hub: true,
    weather: 4.5,
    congestion: 2.25,
    prior_delay: 68,
    taxi_out: 29,
  },
};

export function LiveDemoTeaser() {
  const [scenario, setScenario] = useState<"calm" | "storm" | "cascade">("storm");
  const [weather, setWeather] = useState(SCENARIOS.storm.weather);
  const [congestion, setCongestion] = useState(SCENARIOS.storm.congestion);
  const [priorDelay, setPriorDelay] = useState(SCENARIOS.storm.prior_delay);
  const [pred, setPred] = useState<PredictFlightResponse | null>(null);

  const selectScenario = (key: "calm" | "storm" | "cascade") => {
    setScenario(key);
    setWeather(SCENARIOS[key].weather);
    setCongestion(SCENARIOS[key].congestion);
    setPriorDelay(SCENARIOS[key].prior_delay);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      api
        .predictFlight({
          carrier: "AL6",
          hub: SCENARIOS[scenario].hub,
          month: 7,
          dow: 4,
          hour: 18,
          distance: 1350,
          weather,
          congestion,
          prior_delay: priorDelay,
          taxi_out: SCENARIOS[scenario].taxi_out,
        })
        .then(setPred)
        .catch(() => {});
    }, 160);
    return () => clearTimeout(t);
  }, [scenario, weather, congestion, priorDelay]);

  const riskColor =
    pred?.risk_level === "HIGH"
      ? "text-rose-400"
      : pred?.risk_level === "MODERATE"
      ? "text-amber-400"
      : "text-emerald-400";

  return (
    <Section id="demo">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Interactive Demo
          </span>
          <h2 className="mt-2 font-display font-semibold text-3xl sm:text-5xl text-slate-900 dark:text-white tracking-tight">
            Test a flight in real time.
          </h2>
        </div>
        <Link to="/app/simulator">
          <Button variant="secondary" size="md">
            <span>Full Simulator</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        </Link>
      </div>

      <Card className="p-6 sm:p-8 bg-white/90 dark:bg-surface-dark">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Controls */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Choose a Flight Preset
              </div>
              <Tabs
                layoutId="landing-demo-preset"
                value={scenario}
                onChange={selectScenario}
                options={[
                  { id: "calm", label: "Clear Morning" },
                  { id: "storm", label: "Stormy Hub" },
                  { id: "cascade", label: "Late Cascade" },
                ]}
              />
            </div>

            <Slider
              label="Weather Severity (0–10)"
              value={weather}
              min={0}
              max={10}
              step={0.2}
              formatValue={(v) => v.toFixed(1)}
              onChange={setWeather}
            />
            <Slider
              label="Airport Congestion (0.2–3.5)"
              value={congestion}
              min={0.2}
              max={3.5}
              step={0.05}
              formatValue={(v) => v.toFixed(2)}
              onChange={setCongestion}
            />
            <Slider
              label="Inbound Prior Delay (min)"
              value={priorDelay}
              min={0}
              max={180}
              step={5}
              formatValue={(v) => `${v} min`}
              onChange={setPriorDelay}
            />
          </div>

          {/* Live Output */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-canvas-dark/70 p-6 space-y-5">
              {pred ? (
                <>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Live Model Output
                      </div>
                      <div className={`text-3xl font-display font-bold mt-1 ${riskColor}`}>
                        {pred.risk_level} RISK &middot; {pred.risk_score_pct}%
                      </div>
                    </div>
                    <ClusterBadge cluster={pred.predicted_cluster} />
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    Assigned regime:{" "}
                    <strong className="text-slate-900 dark:text-white">
                      {pred.cluster_profile.label}
                    </strong>{" "}
                    (avg delay {pred.cluster_profile.delay.toFixed(1)} min)
                  </div>

                  {pred.matched_rules[0] ? (
                    <div className="p-4 rounded-xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-white/10 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-sky-500">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Top Triggered Rule</span>
                        </span>
                        <LiftBadge lift={pred.matched_rules[0].lift} />
                      </div>
                      <div className="text-xs font-mono text-slate-700 dark:text-slate-300">
                        {pred.matched_rules[0].antecedents.join(" + ")} &rarr;{" "}
                        <strong className="text-rose-500">
                          {pred.matched_rules[0].consequent}
                        </strong>{" "}
                        ({(pred.matched_rules[0].confidence * 100).toFixed(0)}% conf)
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-white/10 text-xs text-slate-500">
                      No delay risk rules triggered under these calm conditions.
                    </div>
                  )}
                </>
              ) : (
                <div className="py-12 text-center text-xs text-slate-400">
                  Connecting to live prediction engine...
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>
    </Section>
  );
}
