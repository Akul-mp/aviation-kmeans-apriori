import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Play,
  SlidersHorizontal,
  Sun,
  Moon,
  LayoutDashboard,
  ScatterChart,
  GitCompareArrows,
  TableProperties,
  PlaneTakeoff,
  Database,
  BookOpen,
  Home,
} from "lucide-react";
import { useApp } from "../context/AppContext";

interface CommandAction {
  id: string;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  perform: () => void;
}

export function CommandPalette() {
  const navigate = useNavigate();
  const {
    commandOpen,
    setCommandOpen,
    runPipeline,
    setSettingsOpen,
    toggleDarkMode,
    darkMode,
  } = useApp();
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    if (commandOpen) {
      setQuery("");
      setSelectedIdx(0);
    }
  }, [commandOpen]);

  const actions: CommandAction[] = useMemo(
    () => [
      {
        id: "run",
        label: "Run Pipeline Now",
        group: "Actions",
        icon: Play,
        perform: () => runPipeline(),
      },
      {
        id: "settings",
        label: "Open Advanced Settings",
        group: "Actions",
        icon: SlidersHorizontal,
        perform: () => setSettingsOpen(true),
      },
      {
        id: "theme",
        label: darkMode ? "Switch to Light Theme" : "Switch to Dark Theme",
        group: "Actions",
        icon: darkMode ? Sun : Moon,
        perform: () => toggleDarkMode(),
      },
      {
        id: "home",
        label: "Landing Page",
        group: "Navigation",
        icon: Home,
        perform: () => navigate("/"),
      },
      {
        id: "about",
        label: "About & How to Use",
        group: "Dashboard",
        icon: BookOpen,
        perform: () => navigate("/app/about"),
      },
      {
        id: "overview",
        label: "Overview",
        group: "Dashboard",
        icon: LayoutDashboard,
        perform: () => navigate("/app"),
      },
      {
        id: "clustering",
        label: "K-Means Clustering",
        group: "Dashboard",
        icon: ScatterChart,
        perform: () => navigate("/app/clustering"),
      },
      {
        id: "comparison",
        label: "Global vs Cluster-Wise",
        group: "Dashboard",
        icon: GitCompareArrows,
        perform: () => navigate("/app/comparison"),
      },
      {
        id: "rules",
        label: "Rules Explorer",
        group: "Dashboard",
        icon: TableProperties,
        perform: () => navigate("/app/rules"),
      },
      {
        id: "simulator",
        label: "Flight Risk Simulator",
        group: "Dashboard",
        icon: PlaneTakeoff,
        perform: () => navigate("/app/simulator"),
      },
      {
        id: "history",
        label: "Dataset & Run History",
        group: "Dashboard",
        icon: Database,
        perform: () => navigate("/app/history"),
      },
    ],
    [navigate, runPipeline, setSettingsOpen, toggleDarkMode, darkMode]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    if (!commandOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCommandOpen(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && filtered[selectedIdx]) {
        e.preventDefault();
        filtered[selectedIdx].perform();
        setCommandOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commandOpen, filtered, selectedIdx, setCommandOpen]);

  return (
    <AnimatePresence>
      {commandOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCommandOpen(false)}
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 w-full max-w-lg rounded-2xl bg-white dark:bg-surface-elevated border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-white/[0.08]">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIdx(0);
                }}
                placeholder="Jump to a page, toggle theme, or run pipeline..."
                className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              <kbd className="px-2 py-0.5 rounded bg-slate-100 dark:bg-white/[0.08] text-[10px] font-mono text-slate-500">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-0.5">
              {filtered.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No matching commands.
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === selectedIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => {
                        item.perform();
                        setCommandOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs transition-colors ${
                        active
                          ? "bg-sky-500/15 text-sky-600 dark:text-sky-300 font-semibold"
                          : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </span>
                      <span className="text-[10px] text-slate-400">{item.group}</span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
