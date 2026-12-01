export interface PipelineRunParams {
  n_rows: number;
  seed: number;
  k_override: number | null;
  min_sup: number;
  min_conf: number;
  min_lift: number;
  max_len: number;
  use_uploaded: boolean;
}

export interface DatasetSummary {
  n_rows: number;
  n_carriers: number;
  hub_pct: number;
  on_time_pct: number;
  minor_delay_pct: number;
  major_delay_pct: number;
  cancel_pct: number;
  mean_dep_delay: number;
}

export interface EvalCurvePoint {
  k: number;
  inertia: number;
  inertia_millions: number;
  silhouette: number;
}

export interface ClusterProfile {
  cluster: number;
  label: string;
  n: number;
  pct: number;
  distance: number;
  hour: number;
  taxi: number;
  weather: number;
  cong: number;
  prior: number;
  delay: number;
  major: number;
  minor: number;
  ontime: number;
  cancel: number;
}

export interface HeatmapRow {
  feature: string;
  label: string;
  cells: {
    cluster: number;
    raw: number;
    norm: number;
  }[];
}

export interface PcaPoint {
  x: number;
  y: number;
  cluster: number;
  carrier: string;
  hub: boolean;
  weather: number;
  congestion: number;
  prior_delay: number;
  dep_delay: number;
}

export interface ClusteringPayload {
  k: number;
  k_mode: "auto" | "manual";
  optimal_k: number;
  silhouette: number;
  optimal_silhouette: number;
  eval_curve: EvalCurvePoint[];
  profiles: ClusterProfile[];
  heatmap: HeatmapRow[];
  pca_variance_pct: number[];
  pca_points: PcaPoint[];
}

export interface AssociationRule {
  cluster: number | null;
  antecedents: string[];
  consequent: "Delay=Major" | "Delay=Minor" | string;
  support: number;
  confidence: number;
  lift: number;
  score: number;
  rule_len: number;
  is_new?: boolean;
  scope?: string;
}

export interface AprioriSummary {
  total_rules: number;
  major_rules: number;
  minor_rules: number;
  mean_lift: number;
  max_lift: number;
  mean_conf: number;
  max_conf: number;
  itemsets: number;
  runtime_s: number;
}

export interface PerClusterApriori extends AprioriSummary {
  cluster: number;
  n_flights: number;
  new_rules: number;
}

export interface AprioriPayload {
  params: {
    min_sup: number;
    min_conf: number;
    min_lift: number;
    max_len: number;
  };
  global: AprioriSummary;
  cluster_wise: AprioriSummary & {
    new_rules_count: number;
    unique_new_rules_count: number;
    speedup_vs_global: number;
  };
  per_cluster: PerClusterApriori[];
  top_global: AssociationRule[];
  top_cluster: AssociationRule[];
  global_rules: AssociationRule[];
  cluster_rules: AssociationRule[];
  new_rules: AssociationRule[];
}

export interface ExperimentResults {
  meta: {
    run_id: string;
    timestamp: string;
    source: "synthetic" | "uploaded_csv" | string;
    seed: number;
    total_runtime_s: number;
  };
  dataset: DatasetSummary;
  clustering: ClusteringPayload;
  apriori: AprioriPayload;
}

export interface ApiStatus {
  loaded: boolean;
  has_uploaded_csv: boolean;
  active_source: string;
  versions: {
    python: string;
    numpy: string;
    pandas: string;
    scikit_learn: string;
  };
  last_run: Record<string, unknown> | null;
}

export interface PredictFlightInput {
  carrier: string;
  hub: boolean;
  month: number;
  dow: number;
  hour: number;
  distance: number;
  weather: number;
  congestion: number;
  prior_delay: number;
  taxi_out: number;
}

export interface PredictFlightResponse {
  predicted_cluster: number;
  cluster_profile: ClusterProfile;
  discretized_items: string[];
  risk_level: "LOW" | "MODERATE" | "HIGH";
  risk_score_pct: number;
  matched_rules_count: number;
  matched_major_count: number;
  matched_minor_count: number;
  matched_rules: AssociationRule[];
}

export interface HistoryRunRow {
  run_id: string;
  timestamp: string;
  source: string;
  n_rows: number;
  seed: number;
  k: number;
  k_mode: string;
  silhouette: number;
  min_sup: number;
  min_conf: number;
  min_lift: number;
  max_len: number;
  global_rules: number;
  cluster_rules: number;
  new_rules: number;
  global_max_lift: number;
  cluster_max_lift: number;
  global_runtime_s: number;
  cluster_runtime_s: number;
  total_runtime_s: number;
}

export interface FlightRecord {
  cluster: number;
  carrier: string;
  origin: number;
  hub: boolean;
  month: number;
  dow: number;
  hour: number;
  distance: number;
  weather: number;
  congestion: number;
  prior_delay: number;
  taxi_out: number;
  dep_delay: number;
  cancelled: boolean;
  cause: string;
}

export interface FlightsResponse {
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  rows: FlightRecord[];
}
