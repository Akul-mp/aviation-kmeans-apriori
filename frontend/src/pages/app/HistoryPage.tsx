import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import { api } from "../../api/client";
import { useApp } from "../../context/AppContext";
import { CARRIERS } from "../../theme/tokens";
import type { FlightRecord, HistoryRunRow } from "../../types/analytics";
import { Card } from "../../components/ui/Card";
import { SectionHeader } from "../../components/ui/Section";
import { Tabs } from "../../components/ui/Tabs";
import { ClusterBadge, Badge } from "../../components/ui/Badge";

export function HistoryPage() {
  const navigate = useNavigate();
  const { results, loadHistoricalRun } = useApp();
  const [subTab, setSubTab] = useState<"history" | "flights">("history");

  const [historyRuns, setHistoryRuns] = useState<HistoryRunRow[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingRunId, setLoadingRunId] = useState("");

  const [flights, setFlights] = useState<{
    total: number;
    page: number;
    total_pages: number;
    rows: FlightRecord[];
  }>({ total: 0, page: 1, total_pages: 1, rows: [] });
  const [page, setPage] = useState(1);
  const [clusterFilter, setClusterFilter] = useState("");
  const [carrierFilter, setCarrierFilter] = useState("");
  const [delayBand, setDelayBand] = useState("");
  const [loadingFlights, setLoadingFlights] = useState(false);

  const runId = results?.meta.run_id || "";

  useEffect(() => {
    setLoadingHistory(true);
    api
      .getHistory(50)
      .then((res) => setHistoryRuns(res.runs || []))
      .finally(() => setLoadingHistory(false));
  }, [runId]);

  useEffect(() => {
    if (subTab !== "flights") return;
    let cancelled = false;
    setLoadingFlights(true);
    api
      .getFlights({
        page,
        pageSize: 20,
        cluster: clusterFilter,
        carrier: carrierFilter,
        delayBand,
      })
      .then((res) => {
        if (!cancelled) setFlights(res);
      })
      .finally(() => {
        if (!cancelled) setLoadingFlights(false);
      });
    return () => {
      cancelled = true;
    };
  }, [subTab, page, clusterFilter, carrierFilter, delayBand, runId]);

  if (!results) return null;

  const handleLoadRun = async (id: string) => {
    setLoadingRunId(id);
    try {
      const payload = await api.getHistoryRun(id);
      loadHistoricalRun(payload);
      navigate("/app");
    } finally {
      setLoadingRunId("");
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Dataset & Run History"
        subtitle="Reload past SQLite experiments or inspect clustered flight records"
        right={
          <Tabs
            layoutId="history-subtab-pill"
            value={subTab}
            onChange={setSubTab}
            options={[
              { id: "history", label: `Past Runs (${historyRuns.length})` },
              {
                id: "flights",
                label: `Flight Records (${results.dataset.n_rows.toLocaleString()})`,
              },
            ]}
          />
        }
      />

      {subTab === "history" ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/[0.08]">
                  <th className="text-left px-4 py-3.5 font-semibold">Run ID</th>
                  <th className="text-left px-4 py-3.5 font-semibold">Source</th>
                  <th className="text-right px-4 py-3.5 font-semibold">Flights</th>
                  <th className="text-right px-4 py-3.5 font-semibold">Groups</th>
                  <th className="text-right px-4 py-3.5 font-semibold">Global</th>
                  <th className="text-right px-4 py-3.5 font-semibold">Cluster</th>
                  <th className="text-right px-4 py-3.5 font-semibold">Hidden</th>
                  <th className="text-right px-4 py-3.5 font-semibold">Time</th>
                  <th className="text-right px-4 py-3.5 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05] tabular-nums">
                {loadingHistory ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      Loading runs...
                    </td>
                  </tr>
                ) : historyRuns.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      No saved runs yet. Click Run Pipeline to save your first experiment.
                    </td>
                  </tr>
                ) : (
                  historyRuns.map((run) => {
                    const isCurrent = run.run_id === results.meta.run_id;
                    return (
                      <tr
                        key={run.run_id}
                        className={
                          isCurrent
                            ? "bg-sky-500/10"
                            : "hover:bg-slate-50/70 dark:hover:bg-white/[0.02]"
                        }
                      >
                        <td className="px-4 py-3 font-mono text-[11px] font-semibold text-slate-900 dark:text-white">
                          <span className="mr-2">{run.run_id}</span>
                          {isCurrent && <Badge tone="sky">Active</Badge>}
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-300">
                          {run.source === "uploaded_csv" ? "Custom CSV" : "Synthetic"}
                        </td>
                        <td className="px-4 py-3 text-right">{run.n_rows.toLocaleString()}</td>
                        <td className="px-4 py-3 text-right">
                          K={run.k} ({run.silhouette.toFixed(3)})
                        </td>
                        <td className="px-4 py-3 text-right">{run.global_rules}</td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">
                          {run.cluster_rules}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-sky-400">
                          +{run.new_rules}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-400">
                          {run.total_runtime_s.toFixed(2)}s
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleLoadRun(run.run_id)}
                            disabled={isCurrent || loadingRunId === run.run_id}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] disabled:opacity-40 font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-400"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{loadingRunId === run.run_id ? "Loading..." : "Load"}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card className="p-4 flex flex-wrap items-center gap-3">
            <select
              value={clusterFilter}
              onChange={(e) => {
                setClusterFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-white bg-slate-50 dark:bg-white/[0.04]"
            >
              <option value="" className="bg-white dark:bg-surface-dark">
                All Groups
              </option>
              {results.clustering.profiles.map((p) => (
                <option key={p.cluster} value={p.cluster} className="bg-white dark:bg-surface-dark">
                  Group {p.cluster} ({p.label})
                </option>
              ))}
            </select>

            <select
              value={carrierFilter}
              onChange={(e) => {
                setCarrierFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-white bg-slate-50 dark:bg-white/[0.04]"
            >
              <option value="" className="bg-white dark:bg-surface-dark">
                All Carriers
              </option>
              {CARRIERS.map((c) => (
                <option key={c} value={c} className="bg-white dark:bg-surface-dark">
                  {c}
                </option>
              ))}
            </select>

            <select
              value={delayBand}
              onChange={(e) => {
                setDelayBand(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-white bg-slate-50 dark:bg-white/[0.04]"
            >
              <option value="" className="bg-white dark:bg-surface-dark">
                All Delay Bands
              </option>
              <option value="OnTime" className="bg-white dark:bg-surface-dark">
                On-Time (&le;14m)
              </option>
              <option value="Minor" className="bg-white dark:bg-surface-dark">
                Minor (15&ndash;60m)
              </option>
              <option value="Major" className="bg-white dark:bg-surface-dark">
                Major (&gt;60m)
              </option>
            </select>

            <div className="ml-auto text-xs text-slate-400 tabular-nums">
              {loadingFlights ? "Loading..." : `${flights.total.toLocaleString()} flights`}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/[0.08]">
                    <th className="text-left px-3 py-3 font-semibold">Group</th>
                    <th className="text-left px-3 py-3 font-semibold">Carrier</th>
                    <th className="text-left px-3 py-3 font-semibold">Airport</th>
                    <th className="text-right px-3 py-3 font-semibold">Dist</th>
                    <th className="text-right px-3 py-3 font-semibold">Weather</th>
                    <th className="text-right px-3 py-3 font-semibold">Cong</th>
                    <th className="text-right px-3 py-3 font-semibold">Prior</th>
                    <th className="text-right px-3 py-3 font-semibold">Dep Delay</th>
                    <th className="text-left px-3 py-3 font-semibold">Cause</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05] tabular-nums">
                  {flights.rows.map((row, idx) => {
                    const isMajor = row.dep_delay > 60;
                    const isMinor = row.dep_delay > 14 && row.dep_delay <= 60;
                    return (
                      <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                        <td className="px-3 py-2.5">
                          <ClusterBadge cluster={row.cluster} />
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-white">
                          {row.carrier}
                        </td>
                        <td className="px-3 py-2.5 text-slate-500 dark:text-slate-300">
                          {row.hub ? `Hub #${row.origin}` : `Reg #${row.origin}`}
                        </td>
                        <td className="px-3 py-2.5 text-right">{row.distance} mi</td>
                        <td className="px-3 py-2.5 text-right">{Number(row.weather).toFixed(1)}</td>
                        <td className="px-3 py-2.5 text-right">
                          {Number(row.congestion).toFixed(2)}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {Number(row.prior_delay).toFixed(0)}m
                        </td>
                        <td
                          className={`px-3 py-2.5 text-right font-bold ${
                            isMajor
                              ? "text-rose-400"
                              : isMinor
                              ? "text-amber-400"
                              : "text-emerald-400"
                          }`}
                        >
                          {Number(row.dep_delay).toFixed(1)}m
                        </td>
                        <td className="px-3 py-2.5 text-slate-400">{row.cause}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3 bg-slate-50/60 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>
                Page {flights.page} of {flights.total_pages.toLocaleString()}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-3 py-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] disabled:opacity-40 font-semibold"
                >
                  Prev
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(flights.total_pages, p + 1))}
                  disabled={page >= flights.total_pages}
                  className="px-3 py-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] disabled:opacity-40 font-semibold"
                >
                  Next
                </button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
