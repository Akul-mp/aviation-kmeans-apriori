import React from "react";
import { Play, Upload } from "lucide-react";
import { useApp } from "../context/AppContext";
import { Drawer } from "./ui/Drawer";
import { Tabs } from "./ui/Tabs";
import { Slider } from "./ui/Slider";
import { Button } from "./ui/Button";

export function AdvancedSettingsDrawer() {
  const {
    settingsOpen,
    setSettingsOpen,
    params,
    setParams,
    runPipeline,
    isRunning,
    status,
    setUploadOpen,
  } = useApp();

  const sizeValue = params.use_uploaded ? "uploaded" : String(params.n_rows);
  const sizeOptions = [
    { id: "10000", label: "10K" },
    { id: "50000", label: "50K" },
    { id: "100000", label: "100K" },
    { id: "300000", label: "300K" },
    ...(status?.has_uploaded_csv ? [{ id: "uploaded", label: "CSV" }] : []),
  ];

  const kValue = params.k_override === null ? "auto" : String(params.k_override);
  const kOptions = [
    { id: "auto", label: "Auto" },
    { id: "2", label: "2" },
    { id: "3", label: "3" },
    { id: "4", label: "4" },
    { id: "5", label: "5" },
    { id: "6", label: "6" },
    { id: "7", label: "7" },
    { id: "8", label: "8" },
  ];

  return (
    <Drawer
      open={settingsOpen}
      onClose={() => setSettingsOpen(false)}
      title="Advanced Settings"
      subtitle="Tune dataset volume, cluster count, and association rule thresholds."
    >
      <div className="space-y-6">
        {/* Dataset Size Segmented Pill */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Dataset Size (Flights)
            </label>
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                setUploadOpen(true);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline"
            >
              <Upload className="w-3 h-3" />
              <span>Upload CSV</span>
            </button>
          </div>
          <Tabs
            layoutId="settings-size-pill"
            options={sizeOptions}
            value={sizeValue}
            onChange={(val) => {
              if (val === "uploaded") {
                setParams((p) => ({ ...p, use_uploaded: true }));
              } else {
                setParams((p) => ({
                  ...p,
                  use_uploaded: false,
                  n_rows: Number(val),
                }));
              }
            }}
            className="w-full justify-between"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Pick how many simulated BTS-style flights to analyze, or switch to your uploaded CSV.
          </p>
        </div>

        {/* K Groups Segmented Pill */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Flight Groups (K-Means Clusters)
          </label>
          <Tabs
            layoutId="settings-k-pill"
            options={kOptions}
            value={kValue}
            onChange={(val) =>
              setParams((p) => ({
                ...p,
                k_override: val === "auto" ? null : Number(val),
              }))
            }
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Auto uses the Silhouette score to pick the cleanest separation across 2&ndash;8 flight groups.
          </p>
        </div>

        <div className="border-t border-slate-100 dark:border-white/[0.08] pt-5 space-y-5">
          <Slider
            label="Minimum Support"
            value={params.min_sup}
            min={0.002}
            max={0.08}
            step={0.002}
            formatValue={(v) => `${(v * 100).toFixed(1)}%`}
            helperText="How often a pattern must appear in a group to count. Lower values uncover rarer storm or late-night rules."
            onChange={(v) => setParams((p) => ({ ...p, min_sup: Number(v.toFixed(4)) }))}
          />

          <Slider
            label="Minimum Confidence"
            value={params.min_conf}
            min={0.1}
            max={0.9}
            step={0.05}
            formatValue={(v) => `${Math.round(v * 100)}%`}
            helperText="Minimum probability that a flight gets delayed when the rule's conditions happen."
            onChange={(v) => setParams((p) => ({ ...p, min_conf: Number(v.toFixed(2)) }))}
          />

          <Slider
            label="Minimum Lift"
            value={params.min_lift}
            min={1.0}
            max={6.0}
            step={0.2}
            formatValue={(v) => `${v.toFixed(1)}x`}
            helperText="How much stronger the delay risk must be compared to random chance (1.0x = baseline)."
            onChange={(v) => setParams((p) => ({ ...p, min_lift: Number(v.toFixed(1)) }))}
          />
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-white/[0.08] flex gap-2.5">
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => setSettingsOpen(false)}
          >
            Close
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            disabled={isRunning}
            onClick={() => {
              setSettingsOpen(false);
              runPipeline();
            }}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Apply &amp; Run</span>
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
