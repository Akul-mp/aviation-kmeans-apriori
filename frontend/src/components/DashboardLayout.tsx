import React, { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  LayoutDashboard,
  ScatterChart,
  GitCompareArrows,
  TableProperties,
  PlaneTakeoff,
  Database,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  SlidersHorizontal,
  Upload,
  FileSpreadsheet,
  FileText,
  ChevronDown,
  Command,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { api } from "../api/client";
import { ThemeToggle } from "./ui/Toggle";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { PipelineStepper } from "./PipelineStepper";
import { BrandLogo } from "./ui/BrandLogo";

const NAV_ITEMS = [
  { to: "/app/about", label: "About & How to Use", icon: BookOpen, end: false },
  { to: "/app", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/app/clustering", label: "K-Means Clustering", icon: ScatterChart, end: false },
  { to: "/app/comparison", label: "Global vs Cluster-Wise", icon: GitCompareArrows, end: false },
  { to: "/app/rules", label: "Rules Explorer", icon: TableProperties, badge: "rules", end: false },
  { to: "/app/simulator", label: "Flight Risk Simulator", icon: PlaneTakeoff, badge: "live", end: false },
  { to: "/app/history", label: "Dataset & Run History", icon: Database, end: false },
];

const ROUTE_TITLES: Record<string, string> = {
  "/app": "Overview",
  "/app/about": "About & How to Use",
  "/app/clustering": "K-Means Clustering",
  "/app/comparison": "Global vs Cluster-Wise",
  "/app/rules": "Rules Explorer",
  "/app/simulator": "Flight Risk Simulator",
  "/app/history": "Dataset & Run History",
};

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-36 rounded-card bg-slate-200/70 dark:bg-white/[0.04]" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-card bg-slate-200/70 dark:bg-white/[0.04]" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 h-80 rounded-card bg-slate-200/70 dark:bg-white/[0.04]" />
        <div className="lg:col-span-7 h-80 rounded-card bg-slate-200/70 dark:bg-white/[0.04]" />
      </div>
    </div>
  );
}

export function DashboardLayout() {
  const location = useLocation();
  const {
    results,
    initialLoading,
    isRunning,
    runStage,
    runStepIdx,
    runPipeline,
    darkMode,
    toggleDarkMode,
    setSettingsOpen,
    setUploadOpen,
    setCommandOpen,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const newRulesCount = results?.apriori.cluster_wise.new_rules_count ?? 0;
  const pageTitle = ROUTE_TITLES[location.pathname] || "Dashboard";

  const sidebarBody = (isMobile = false) => (
    <div
      className={`h-full flex flex-col bg-white dark:bg-surface-dark border-r border-slate-200/80 dark:border-white/[0.08] transition-all duration-200 ${
        !isMobile && collapsed ? "w-[74px]" : "w-60"
      }`}
    >
      {/* Brand */}
      <div className="px-4 py-4 flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06]">
        <Link to="/" className="min-w-0">
          <BrandLogo size="md" showWordmark={isMobile || !collapsed} />
        </Link>

        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Nav Links */}
      <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => isMobile && setMobileOpen(false)}
              title={!isMobile && collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] transition-all ${
                  isActive
                    ? "bg-sky-500/12 text-sky-600 dark:text-sky-300 font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white font-medium"
                }`
              }
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                {(isMobile || !collapsed) && <span className="truncate">{item.label}</span>}
              </span>

              {(isMobile || !collapsed) && item.badge === "rules" && newRulesCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300 tabular-nums">
                  +{newRulesCount}
                </span>
              )}
              {(isMobile || !collapsed) && item.badge === "live" && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Info */}
      {(isMobile || !collapsed) && (
        <div className="p-3.5 border-t border-slate-100 dark:border-white/[0.06]">
          <div className="rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06] px-3 py-2.5 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Source</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {results?.meta.source === "uploaded_csv" ? "Custom CSV" : "BTS Synthetic"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Flights</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                {(results?.dataset.n_rows ?? 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#07090F] text-slate-900 dark:text-[#F4F6FA] transition-colors">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">
        {sidebarBody(false)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="relative z-10 h-full"
            >
              {sidebarBody(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar with Breadcrumb */}
        <header className="sticky top-0 z-30 bg-white/85 dark:bg-surface-dark/85 backdrop-blur-xl border-b border-slate-200/80 dark:border-white/[0.08] px-4 sm:px-6 py-3">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
            {/* Left: Mobile Trigger + Breadcrumb */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300"
              >
                <Menu className="w-4 h-4" />
              </button>

              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
                <Link
                  to="/"
                  className="text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors hidden sm:inline"
                >
                  SkyPulse
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
                <span className="font-semibold text-slate-900 dark:text-white truncate">
                  {pageTitle}
                </span>
              </nav>
            </div>

            {/* Right: Command + Settings + Upload + Export + Run + Theme */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="hidden md:inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                title="Open Command Palette (Ctrl+K)"
              >
                <Command className="w-3.5 h-3.5" />
                <span>Quick Jump</span>
                <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-white/10 text-[10px] font-mono">
                  Ctrl+K
                </kbd>
              </button>

              <Button
                variant="secondary"
                size="md"
                onClick={() => setSettingsOpen(true)}
                title="Open Advanced Settings Drawer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
                <span className="hidden md:inline">Advanced settings</span>
              </Button>

              <Button
                variant="secondary"
                size="md"
                onClick={() => setUploadOpen(true)}
                disabled={isRunning}
                title="Upload Custom CSV"
              >
                <Upload className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Upload CSV</span>
              </Button>

              <div className="relative" ref={exportRef}>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setExportOpen((v) => !v)}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Export</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </Button>

                {exportOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-white dark:bg-surface-elevated border border-slate-200 dark:border-white/10 shadow-2xl p-1.5 z-40">
                    <a
                      href={api.exportRulesCsvUrl()}
                      download="aviation_association_rules.csv"
                      onClick={() => setExportOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                      <span>Export Rules (CSV)</span>
                    </a>
                    <a
                      href={api.exportReportHtmlUrl()}
                      download="aviation_kmeans_apriori_report.html"
                      onClick={() => setExportOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
                    >
                      <FileText className="w-4 h-4 text-sky-400" />
                      <span>HTML Report</span>
                    </a>
                  </div>
                )}
              </div>

              <Button
                variant="primary"
                size="md"
                disabled={isRunning}
                onClick={() => runPipeline()}
              >
                {isRunning ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span className="hidden sm:inline">{runStage || "Running..."}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Run Pipeline</span>
                  </>
                )}
              </Button>

              <ThemeToggle darkMode={darkMode} onToggle={toggleDarkMode} />
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          {isRunning && (
            <Card className="p-5 border-sky-400/40 bg-sky-500/5">
              <div className="text-xs font-semibold text-sky-500 dark:text-sky-300 mb-3">
                Running Pipeline &mdash; {runStage}
              </div>
              <PipelineStepper activeStage={runStepIdx} isRunning={true} />
            </Card>
          )}

          {initialLoading && location.pathname !== "/app/about" ? (
            <DashboardSkeleton />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>
    </div>
  );
}
