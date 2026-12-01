import React, { useEffect, useState } from "react";
import {
  PlaneTakeoff,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Loader2,
} from "lucide-react";
import { api } from "../../api/client";
import { CARRIERS, DAYS_OF_WEEK, MONTHS } from "../../theme/tokens";
import type { PredictFlightInput, PredictFlightResponse } from "../../types/analytics";
import { Card } from "../../components/ui/Card";
import { SectionHeader } from "../../components/ui/Section";
import { Tabs } from "../../components/ui/Tabs";
import { Slider } from "../../components/ui/Slider";
import {
  ClusterBadge,
  AntecedentPill,
  ConsequentBadge,
  LiftBadge,
  NewRuleBadge,
} from "../../components/ui/Badge";

const PRESETS: Record<string, PredictFlightInput> = {
  calm: {
    carrier: "AL3",
    hub: false,
    month: 4,
    dow: 2,
    hour: 9,
    distance: 420,
    weather: 1.2,
    congestion: 0.75,
    prior_delay: 0,
    taxi_out: 11,
  },
  storm: {
    carrier: "AL6",
    hub: true,
    month: 7,
    dow: 4,
    hour: 18,
    distance: 1350,
    weather: 7.8,
    congestion: 2.55,
    prior_delay: 25,
    taxi_out: 34,
  },
  cascade: {
    carrier: "AL8",
    hub: true,
    month: 12,
    dow: 0,
    hour: 21,
    distance: 1950,
    weather: 4.5,
    congestion: 2.25,
    prior_delay: 68,
    taxi_out: 29,
  },
};

function RiskGauge({
  scorePct,
  riskLevel,
}: {
  scorePct: number;
  riskLevel: "LOW" | "MODERATE" | "HIGH";
}) {
  const clamped = Math.max(0, Math.min(100, Number(scorePct) || 0));
  const radius = 62;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);
  const strokeColor =
    riskLevel === "HIGH" ? "#FB7185" : riskLevel === "MODERATE" ? "#FB923C" : "#34D399";

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg width="160" height="96" viewBox="0 0 160 96">
        <path
          d="M 18 82 A 62 62 0 0 1 142 82"
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-white/10"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 18 82 A 62 62 0 0 1 142 82"
          fill="none"
          stroke={strokeColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: "stroke-dashoffset 400ms ease, stroke 250ms ease" }}
        />
      </svg>
      <div className="absolute bottom-1 text-center">
        <div className="text-2xl font-display font-bold text-slate-900 dark:text-white tabular-nums">
          {clamped.toFixed(0)}%
        </div>
        <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
          Risk Meter
        </div>
      </div>
    </div>
  );
}

export function SimulatorPage() {
  const [preset, setPreset] = useState<"calm" | "storm" | "cascade">("storm");
  const [form, setForm] = useState<PredictFlightInput>(PRESETS.storm);
  const [prediction, setPrediction] = useState<PredictFlightResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      api
        .predictFlight(form)
        .then(setPrediction)
        .catch((err) => setError(err instanceof Error ? err.message : "Prediction failed"))
        .finally(() => setLoading(false));
    }, 180);
    return () => clearTimeout(timer);
  }, [form]);

  const update = <K extends keyof PredictFlightInput>(key: K, val: PredictFlightInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: val }));

  const riskBadge =
    prediction?.risk_level === "HIGH"
      ? { cls: "bg-rose-500/15 text-rose-400 border-rose-500/30", icon: ShieldAlert }
      : prediction?.risk_level === "MODERATE"
      ? { cls: "bg-amber-500/15 text-amber-400 border-amber-500/30", icon: AlertTriangle }
      : { cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", icon: CheckCircle2 };

  const RiskIcon = riskBadge.icon;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Flight Risk Simulator"
        subtitle="Configure flight conditions to predict its K-Means group and matching delay triggers"
        right={
          <Tabs
            layoutId="sim-preset-pill"
            value={preset}
            onChange={(p) => {
              setPreset(p);
              setForm(PRESETS[p]);
            }}
            options={[
              { id: "calm", label: "Clear Morning" },
              { id: "storm", label: "Stormy Hub" },
              { id: "cascade", label: "Late Cascade" },
            ]}
          />
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06] pb-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <PlaneTakeoff className="w-4 h-4 text-sky-400" />
              <span>Dispatch Parameters</span>
            </h3>
            {loading && <Loader2 className="w-4 h-4 animate-spin text-sky-400" />}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Carrier</span>
              <select
                value={form.carrier}
                onChange={(e) => update("carrier", e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2 font-medium text-slate-900 dark:text-white bg-slate-50 dark:bg-white/[0.04]"
              >
                {CARRIERS.map((c) => (
                  <option key={c} value={c} className="bg-white dark:bg-surface-dark">
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Airport</span>
              <select
                value={form.hub ? "hub" : "regional"}
                onChange={(e) => update("hub", e.target.value === "hub")}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2 font-medium text-slate-900 dark:text-white bg-slate-50 dark:bg-white/[0.04]"
              >
                <option value="hub" className="bg-white dark:bg-surface-dark">
                  Major Hub
                </option>
                <option value="regional" className="bg-white dark:bg-surface-dark">
                  Regional
                </option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Month</span>
              <select
                value={form.month}
                onChange={(e) => update("month", Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2 font-medium text-slate-900 dark:text-white bg-slate-50 dark:bg-white/[0.04]"
              >
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value} className="bg-white dark:bg-surface-dark">
                    {m.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Day</span>
              <select
                value={form.dow}
                onChange={(e) => update("dow", Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2 font-medium text-slate-900 dark:text-white bg-slate-50 dark:bg-white/[0.04]"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d.value} value={d.value} className="bg-white dark:bg-surface-dark">
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-4 pt-1">
            <Slider
              label="Departure Hour"
              value={form.hour}
              min={5}
              max={23}
              step={1}
              formatValue={(v) => `${v}:00`}
              onChange={(v) => update("hour", v)}
            />
            <Slider
              label="Route Distance"
              value={form.distance}
              min={120}
              max={4800}
              step={50}
              formatValue={(v) => `${v} mi`}
              onChange={(v) => update("distance", v)}
            />
            <Slider
              label="Weather Severity (0–10)"
              value={form.weather}
              min={0}
              max={10}
              step={0.2}
              formatValue={(v) => v.toFixed(1)}
              onChange={(v) => update("weather", v)}
            />
            <Slider
              label="Airport Congestion (0.2–3.5)"
              value={form.congestion}
              min={0.2}
              max={3.5}
              step={0.05}
              formatValue={(v) => v.toFixed(2)}
              onChange={(v) => update("congestion", v)}
            />
            <Slider
              label="Inbound Prior Delay"
              value={form.prior_delay}
              min={0}
              max={180}
              step={5}
              formatValue={(v) => `${v} min`}
              onChange={(v) => update("prior_delay", v)}
            />
            <Slider
              label="Taxi-Out Time"
              value={form.taxi_out}
              min={3}
              max={70}
              step={1}
              formatValue={(v) => `${v} min`}
              onChange={(v) => update("taxi_out", v)}
            />
          </div>
        </Card>

        <div className="lg:col-span-7 space-y-5">
          {error && (
            <Card className="p-4 border-rose-500/30 bg-rose-500/10 text-rose-400 text-xs">
              {error}
            </Card>
          )}

          {prediction && (
            <>
              <Card className="p-6">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                  <div className="space-y-2.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${riskBadge.cls}`}
                      >
                        <RiskIcon className="w-3.5 h-3.5" />
                        <span>{prediction.risk_level} RISK</span>
                      </span>
                      <ClusterBadge cluster={prediction.predicted_cluster} />
                    </div>

                    <h3 className="text-xl font-display font-semibold text-slate-900 dark:text-white">
                      {prediction.cluster_profile.label}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      Group average delay:{" "}
                      <strong className="text-slate-900 dark:text-white">
                        {prediction.cluster_profile.delay.toFixed(1)} min
                      </strong>{" "}
                      &middot; Major delay rate:{" "}
                      <strong className="text-slate-900 dark:text-white">
                        {prediction.cluster_profile.major.toFixed(1)}%
                      </strong>
                    </p>

                    <div className="flex flex-wrap pt-1">
                      {prediction.discretized_items.map((item) => (
                        <AntecedentPill key={item} text={item} />
                      ))}
                    </div>
                  </div>

                  <div className="shrink-0">
                    <RiskGauge
                      scorePct={prediction.risk_score_pct}
                      riskLevel={prediction.risk_level}
                    />
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="mb-4">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    Triggered Rules ({prediction.matched_rules_count})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {prediction.matched_major_count} major-delay &amp;{" "}
                    {prediction.matched_minor_count} minor-delay rules in Group{" "}
                    {prediction.predicted_cluster}
                  </p>
                </div>

                {prediction.matched_rules.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 dark:bg-white/[0.02] rounded-2xl">
                    No high-risk delay rules matched these conditions.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                    {prediction.matched_rules.map((r, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex flex-wrap items-center gap-1">
                          {r.is_new && <NewRuleBadge />}
                          {r.antecedents.map((a) => (
                            <AntecedentPill key={a} text={a} />
                          ))}
                          <span className="text-slate-400 text-xs mx-1">&rarr;</span>
                          <ConsequentBadge consequent={r.consequent} />
                        </div>
                        <div className="flex items-center gap-2.5 text-xs ml-auto tabular-nums">
                          <span className="text-slate-500 dark:text-slate-300">
                            <strong>{(r.confidence * 100).toFixed(0)}%</strong> conf
                          </span>
                          <LiftBadge lift={r.lift} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
