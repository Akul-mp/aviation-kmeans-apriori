export const CLUSTER_COLORS = [
  "#38BDF8", // Group 0 - Sky Blue
  "#2DD4BF", // Group 1 - Teal
  "#22D3EE", // Group 2 - Cyan
  "#FB7185", // Group 3 - Rose (Severe Risk)
  "#F59E0B", // Group 4 - Amber
  "#0284C7", // Group 5 - Deep Azure
  "#34D399", // Group 6 - Emerald
  "#94A3B8", // Group 7 - Slate
] as const;

export function getClusterColor(clusterId: number | null | undefined): string {
  if (clusterId === null || clusterId === undefined) return "#64748B";
  return CLUSTER_COLORS[Math.abs(Number(clusterId)) % CLUSTER_COLORS.length];
}

export const CARRIERS = ["AL1", "AL2", "AL3", "AL4", "AL5", "AL6", "AL7", "AL8"] as const;

export const MONTHS = [
  { value: 1, label: "Jan (Winter)" },
  { value: 2, label: "Feb (Winter)" },
  { value: 3, label: "Mar (Spring)" },
  { value: 4, label: "Apr (Spring)" },
  { value: 5, label: "May (Spring)" },
  { value: 6, label: "Jun (Summer)" },
  { value: 7, label: "Jul (Summer)" },
  { value: 8, label: "Aug (Summer)" },
  { value: 9, label: "Sep (Autumn)" },
  { value: 10, label: "Oct (Autumn)" },
  { value: 11, label: "Nov (Autumn)" },
  { value: 12, label: "Dec (Winter)" },
];

export const DAYS_OF_WEEK = [
  { value: 0, label: "Monday" },
  { value: 1, label: "Tuesday" },
  { value: 2, label: "Wednesday" },
  { value: 3, label: "Thursday" },
  { value: 4, label: "Friday" },
  { value: 5, label: "Saturday" },
  { value: 6, label: "Sunday" },
];
