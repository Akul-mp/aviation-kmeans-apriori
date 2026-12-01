import React, { useMemo, useState } from "react";
import { Search, ArrowUpDown, RotateCcw } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Card } from "../../components/ui/Card";
import { SectionHeader } from "../../components/ui/Section";
import { Tabs } from "../../components/ui/Tabs";
import {
  AntecedentPill,
  ConsequentBadge,
  ClusterBadge,
  LiftBadge,
  NewRuleBadge,
} from "../../components/ui/Badge";

export function RulesExplorerPage() {
  const { results } = useApp();
  const [scopeTab, setScopeTab] = useState("all_cluster");
  const [consequentFilter, setConsequentFilter] = useState<"ALL" | "Delay=Major" | "Delay=Minor">("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"score" | "cluster" | "support" | "confidence" | "lift">("score");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const apriori = results?.apriori;
  const clustering = results?.clustering;

  const clusterIds = useMemo(
    () => (clustering?.profiles || []).map((p) => p.cluster),
    [clustering?.profiles]
  );

  const tabs = useMemo(() => {
    if (!apriori) return [];
    const base = [
      { id: "all_cluster", label: `All Cluster (${apriori.cluster_rules.length})` },
      { id: "new_only", label: `Hidden Patterns (${apriori.new_rules.length})` },
      { id: "global", label: `Global (${apriori.global_rules.length})` },
    ];
    for (const cid of clusterIds) {
      const cnt = apriori.cluster_rules.filter((r) => r.cluster === cid).length;
      base.push({ id: `cluster_${cid}`, label: `Group ${cid} (${cnt})` });
    }
    return base;
  }, [apriori, clusterIds]);

  const filteredRules = useMemo(() => {
    if (!apriori) return [];
    let list = apriori.cluster_rules;
    if (scopeTab === "new_only") list = apriori.new_rules;
    else if (scopeTab === "global") list = apriori.global_rules;
    else if (scopeTab.startsWith("cluster_")) {
      const cid = Number(scopeTab.split("_")[1]);
      list = apriori.cluster_rules.filter((r) => r.cluster === cid);
    }

    if (consequentFilter !== "ALL") {
      list = list.filter((r) => r.consequent === consequentFilter);
    }

    const q = searchTerm.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.antecedents.some((a) => a.toLowerCase().includes(q)) ||
          r.consequent.toLowerCase().includes(q)
      );
    }

    return [...list].sort((a, b) => {
      const va = Number(a[sortBy] ?? -1);
      const vb = Number(b[sortBy] ?? -1);
      if (va < vb) return sortDir === "asc" ? -1 : 1;
      if (va > vb) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [apriori, scopeTab, consequentFilter, searchTerm, sortBy, sortDir]);

  if (!results) return null;

  const totalPages = Math.max(1, Math.ceil(filteredRules.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredRules.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortBy(field);
      setSortDir("desc");
    }
  };

  const resetFilters = () => {
    setScopeTab("all_cluster");
    setConsequentFilter("ALL");
    setSearchTerm("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Rules Explorer"
        subtitle="Filter, search, and sort delay triggers across flight groups and global baseline"
      />

      <Card className="p-4 sm:p-5 space-y-4">
        <Tabs
          layoutId="rules-scope-pill"
          options={tabs}
          value={scopeTab}
          onChange={(val) => {
            setScopeTab(val);
            setPage(1);
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search conditions (e.g. Weather=Severe, Hub)..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-900 dark:text-white focus:outline-none focus:border-sky-400"
            />
          </div>

          <Tabs
            layoutId="rules-consequent-pill"
            value={consequentFilter}
            onChange={(v) => {
              setConsequentFilter(v);
              setPage(1);
            }}
            options={[
              { id: "ALL", label: "All Delays" },
              { id: "Delay=Major", label: "Major (>60m)" },
              { id: "Delay=Minor", label: "Minor (15–60m)" },
            ]}
          />
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/[0.08]">
                <th
                  onClick={() => handleSort("cluster")}
                  className="text-left px-4 py-3.5 font-semibold cursor-pointer hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    Group <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th className="text-left px-4 py-3.5 font-semibold">Conditions (IF)</th>
                <th className="text-left px-4 py-3.5 font-semibold whitespace-nowrap">
                  Outcome (THEN)
                </th>
                <th
                  onClick={() => handleSort("support")}
                  className="text-right px-4 py-3.5 font-semibold cursor-pointer hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1 justify-end">
                    Support <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th
                  onClick={() => handleSort("confidence")}
                  className="text-right px-4 py-3.5 font-semibold cursor-pointer hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1 justify-end">
                    Confidence <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th
                  onClick={() => handleSort("lift")}
                  className="text-right px-4 py-3.5 font-semibold cursor-pointer hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1 justify-end">
                    Lift <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center">
                    <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      No matching rules found
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Try clearing your search or lowering thresholds in Advanced settings.
                    </p>
                    <button
                      onClick={resetFilters}
                      className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-500 text-xs font-semibold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset filters</span>
                    </button>
                  </td>
                </tr>
              ) : (
                pageRows.map((r, i) => (
                  <tr
                    key={i}
                    className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex flex-col items-start gap-1.5">
                        <ClusterBadge cluster={r.cluster} />
                        {r.is_new && <NewRuleBadge />}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap">
                        {r.antecedents.map((a) => (
                          <AntecedentPill key={a} text={a} />
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <ConsequentBadge consequent={r.consequent} />
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-slate-600 dark:text-slate-300 align-top">
                      {(r.support * 100).toFixed(2)}%
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums font-bold text-slate-900 dark:text-white align-top">
                      {(r.confidence * 100).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <LiftBadge lift={r.lift} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 bg-slate-50/60 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            Showing <strong>{pageRows.length}</strong> of{" "}
            <strong>{filteredRules.length.toLocaleString()}</strong> rules
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] disabled:opacity-40 font-semibold"
            >
              Prev
            </button>
            <span className="tabular-nums">
              {safePage} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] disabled:opacity-40 font-semibold"
            >
              Next
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
