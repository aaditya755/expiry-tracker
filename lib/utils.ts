import { ExpiryStatus } from "@/types";

export function getDaysRemaining(expiryDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);
  const diff = expiry.getTime() - today.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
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
  return new Date(expiryDate).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}