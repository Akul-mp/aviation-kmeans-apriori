import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api/client";
import type {
  ApiStatus,
  ExperimentResults,
  PipelineRunParams,
} from "../types/analytics";

export interface ToastItem {
  id: string;
  type: "success" | "error";
  title: string;
  message?: string;
}

interface AppContextValue {
  results: ExperimentResults | null;
  status: ApiStatus | null;
  initialLoading: boolean;
  isRunning: boolean;
  runStage: string;
  runStepIdx: number;
  params: PipelineRunParams;
  setParams: React.Dispatch<React.SetStateAction<PipelineRunParams>>;
  runPipeline: (override?: PipelineRunParams) => Promise<void>;
  loadHistoricalRun: (payload: ExperimentResults) => void;
  refreshStatus: () => Promise<void>;
  darkMode: boolean;
  toggleDarkMode: () => void;
  settingsOpen: boolean;
  setSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  uploadOpen: boolean;
  setUploadOpen: React.Dispatch<React.SetStateAction<boolean>>;
  commandOpen: boolean;
  setCommandOpen: React.Dispatch<React.SetStateAction<boolean>>;
  toasts: ToastItem[];
  addToast: (type: "success" | "error", title: string, message?: string) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [results, setResults] = useState<ExperimentResults | null>(null);
  const [status, setStatus] = useState<ApiStatus | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [runStage, setRunStage] = useState("");
  const [runStepIdx, setRunStepIdx] = useState(1);

  // Dark theme by default
  const [darkMode, setDarkMode] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [params, setParams] = useState<PipelineRunParams>({
    n_rows: 100000,
    seed: 42,
    k_override: null,
    min_sup: 0.01,
    min_conf: 0.3,
    min_lift: 2.0,
    max_len: 4,
    use_uploaded: false,
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const addToast = (type: "success" | "error", title: string, message?: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const refreshStatus = async () => {
    const st = await api.getStatus();
    setStatus(st);
  };

  useEffect(() => {
    let active = true;
    setInitialLoading(true);
    Promise.all([api.getLatestResults(), api.getStatus()])
      .then(([latest, st]) => {
        if (!active) return;
        setResults(latest);
        setStatus(st);
      })
      .catch((err) => {
        if (!active) return;
        addToast(
          "error",
          "Backend unreachable",
          err instanceof Error ? err.message : "Ensure FastAPI is running on port 8000."
        );
      })
      .finally(() => {
        if (active) setInitialLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const runPipeline = async (override?: PipelineRunParams) => {
    const payload = override || params;
    setIsRunning(true);
    setRunStepIdx(1);
    setRunStage("Loading flight records...");

    const t1 = setTimeout(() => {
      setRunStepIdx(2);
      setRunStage("Clustering flight groups (K-Means)...");
    }, 550);
    const t2 = setTimeout(() => {
      setRunStepIdx(4);
      setRunStage("Mining delay patterns (Apriori)...");
    }, 1500);

    try {
      const res = await api.runPipeline(payload);
      setResults(res);
      await refreshStatus();
      addToast(
        "success",
        "Pipeline completed",
        `Mined ${res.apriori.cluster_wise.total_rules} cluster rules (+${res.apriori.cluster_wise.new_rules_count} hidden) in ${res.meta.total_runtime_s.toFixed(2)}s.`
      );
    } catch (err) {
      addToast(
        "error",
        "Pipeline failed",
        err instanceof Error ? err.message : "Check pipeline settings and backend logs."
      );
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      setIsRunning(false);
      setRunStage("");
    }
  };

  const loadHistoricalRun = (payload: ExperimentResults) => {
    setResults(payload);
    addToast("success", "Experiment loaded", `Viewing run ${payload.meta.run_id}.`);
  };

  return (
    <AppContext.Provider
      value={{
        results,
        status,
        initialLoading,
        isRunning,
        runStage,
        runStepIdx,
        params,
        setParams,
        runPipeline,
        loadHistoricalRun,
        refreshStatus,
        darkMode,
        toggleDarkMode: () => setDarkMode((d) => !d),
        settingsOpen,
        setSettingsOpen,
        uploadOpen,
        setUploadOpen,
        commandOpen,
        setCommandOpen,
        toasts,
        addToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
