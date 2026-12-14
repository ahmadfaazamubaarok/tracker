import type { Priority, ProgressStatus } from "@/types/tracker";

export const BULAN_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export const PROJECT_PALETTE = [
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
];

export function formatTanggal(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const clean = dateStr.slice(0, 10);
  const parts = clean.split("-");
  if (parts.length !== 3) return dateStr;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  const month = BULAN_ID[monthIdx] || parts[1];
  return `${day} ${month} ${year}`;
}

export function priorityLabel(priority: Priority | string): string {
  switch (priority) {
    case "low":
      return "Rendah";
    case "high":
      return "Tinggi";
    case "medium":
    default:
      return "Sedang";
  }
}

export function isOverdue(
  deadline: string,
  status: ProgressStatus | string
): boolean {
  if (!deadline || status === "done") return false;
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const todayStr = `${yyyy}-${mm}-${dd}`;
  return deadline.slice(0, 10) < todayStr;
}

export function defaultDeadlinePlus7(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function ensureHttpScheme(domain: string): string {
  const trimmed = (domain || "").trim();
  if (!trimmed) return "#";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}
