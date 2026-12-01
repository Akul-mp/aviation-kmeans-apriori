import React, { useState } from "react";
import { X, UploadCloud, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { api } from "../api/client";
import { useApp } from "../context/AppContext";
import type { DatasetSummary } from "../types/analytics";

const REQUIRED_COLS = [
  "carrier",
  "hub",
  "month",
  "dow",
  "hour",
  "distance",
  "weather",
  "congestion",
  "prior_delay",
  "taxi_out",
  "dep_delay",
];

export function UploadModal() {
  const { uploadOpen, setUploadOpen, params, setParams, runPipeline } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [uploadResult, setUploadResult] = useState<{
    filename: string;
    profile: DatasetSummary;
  } | null>(null);

  if (!uploadOpen) return null;

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const res = await api.uploadCsv(file);
      setUploadResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to validate CSV file.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-surface-dark rounded-card border border-slate-200 dark:border-white/10 shadow-2xl max-w-xl w-full overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100 dark:border-white/[0.08]">
          <div>
            <h3 className="text-base font-display font-semibold text-slate-900 dark:text-white">
              Upload Custom Flight CSV
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Validate your own BTS-schema CSV and run the clustering + Apriori pipeline
            </p>
          </div>
          <button
            onClick={() => setUploadOpen(false)}
            aria-label="Close modal"
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Required Columns
            </div>
            <div className="flex flex-wrap gap-1.5">
              {REQUIRED_COLS.map((c) => (
                <span
                  key={c}
                  className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-xs font-mono text-slate-700 dark:text-slate-300"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>

          <label className="block border-2 border-dashed border-slate-300 dark:border-white/15 hover:border-sky-400 rounded-card p-6 text-center cursor-pointer bg-slate-50/70 dark:bg-white/[0.02] transition-colors">
            <UploadCloud className="w-8 h-8 text-sky-400 mx-auto mb-2" />
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              {file ? file.name : "Click to choose a .csv flight dataset"}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Minimum 100 rows &middot; Optional: origin, cancelled, cause
            </div>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setError("");
                setUploadResult(null);
              }}
            />
          </label>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {uploadResult && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 space-y-2">
              <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>
                  Validated {uploadResult.profile.n_rows.toLocaleString()} flights from{" "}
                  {uploadResult.filename}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs text-emerald-800 dark:text-emerald-300 pt-1">
                <div>
                  On-Time: <strong>{uploadResult.profile.on_time_pct}%</strong>
                </div>
                <div>
                  Minor: <strong>{uploadResult.profile.minor_delay_pct}%</strong>
                </div>
                <div>
                  Major: <strong>{uploadResult.profile.major_delay_pct}%</strong>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-white/[0.08]">
            <button
              onClick={() => setUploadOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            >
              Close
            </button>
            {!uploadResult ? (
              <button
                onClick={handleUpload}
                disabled={!file || uploading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold disabled:opacity-50"
              >
                {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Validate &amp; Store CSV</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  const next = { ...params, use_uploaded: true };
                  setParams(next);
                  setUploadOpen(false);
                  runPipeline(next);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold"
              >
                <span>Run Pipeline on Uploaded CSV</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
