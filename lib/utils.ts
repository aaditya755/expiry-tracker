import { ExpiryStatus } from "@/types";

/** Reads "YYYY-MM-DD" as a local day. `new Date(string)` would use UTC. */
function parseDay(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function getDaysRemaining(expiryDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = parseDay(expiryDate).getTime() - today.getTime();
  return Math.round(diff / (1000 * 60 * 60 * 24));
}

export function getExpiryStatus(expiryDate: string): ExpiryStatus {
  const days = getDaysRemaining(expiryDate);
  if (days < 0) return "expired";
  if (days <= 7) return "warning";
  return "safe";
}

export function getExpiryColor(expiryDate: string): string {
  const status = getExpiryStatus(expiryDate);
  if (status === "expired") return "red";
  if (status === "warning") return "amber";
  return "green";
}

export function formatExpiryDate(expiryDate: string): string {
  return parseDay(expiryDate).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
