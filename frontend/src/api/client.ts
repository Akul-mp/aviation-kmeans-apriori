import type {
  ApiStatus,
  ExperimentResults,
  FlightsResponse,
  HistoryRunRow,
  PipelineRunParams,
  PredictFlightInput,
  PredictFlightResponse,
} from "../types/analytics";

const API_BASE = import.meta.env.VITE_API_BASE || "";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) msg = String(data.detail);
    } catch {
      // ignore non-json error
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getStatus: () => request<ApiStatus>("/api/status"),
  getLatestResults: () => request<ExperimentResults>("/api/results/latest"),
  runPipeline: (payload: PipelineRunParams) =>
    request<ExperimentResults>("/api/pipeline/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  uploadCsv: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ filename: string; profile: ExperimentResults["dataset"] }>(
      "/api/data/upload",
      {
        method: "POST",
        body: fd,
      }
    );
  },
  predictFlight: (payload: PredictFlightInput) =>
    request<PredictFlightResponse>("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  getHistory: (limit = 50) =>
    request<{ runs: HistoryRunRow[] }>(`/api/history?limit=${limit}`),
  getHistoryRun: (runId: string) =>
    request<ExperimentResults>(`/api/history/${encodeURIComponent(runId)}`),
  getFlights: ({
    page = 1,
    pageSize = 20,
    cluster = "",
    carrier = "",
    delayBand = "",
  }: {
    page?: number;
    pageSize?: number;
    cluster?: string;
    carrier?: string;
    delayBand?: string;
  }) => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (cluster !== "") params.set("cluster", String(cluster));
    if (carrier) params.set("carrier", carrier);
    if (delayBand) params.set("delay_band", delayBand);
    return request<FlightsResponse>(`/api/flights?${params.toString()}`);
  },
  exportRulesCsvUrl: () => `${API_BASE}/api/export/rules.csv`,
  exportReportHtmlUrl: () => `${API_BASE}/api/export/report.html`,
};
