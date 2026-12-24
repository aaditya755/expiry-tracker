import { Product } from "@/types";
import { getDaysRemaining } from "./utils";

export type AlertPermission = NotificationPermission | "unsupported";

export function alertPermission(): AlertPermission {
  return "Notification" in window && "serviceWorker" in navigator
    ? Notification.permission
    : "unsupported";
}

export async function requestAlertPermission(): Promise<AlertPermission> {
  const current = alertPermission();
  return current === "default" ? Notification.requestPermission() : current;
}

export function buildAlert(products: Product[], daysBeforeExpiry: number) {
  const expired = products.filter((p) => getDaysRemaining(p.expiryDate) < 0);
  const soon = products.filter((p) => {
    const days = getDaysRemaining(p.expiryDate);
    return days >= 0 && days <= daysBeforeExpiry;
  });
  if (!expired.length && !soon.length) return null;

  const title = [
    expired.length && `${expired.length} expired`,
    soon.length && `${soon.length} expiring soon`,
  ]
    .filter(Boolean)
    .join(", ");
  const names = [...soon, ...expired].map((p) => p.name);
  const extra = names.length - 4;
  const body = names.slice(0, 4).join(", ") + (extra > 0 ? ` +${extra} more` : "");
  return { title, body };
}

export async function showAlert(title: string, body: string) {
  // Chrome on Android only allows notifications through a service worker.
  await navigator.serviceWorker.register("/sw.js");
  const registration = await navigator.serviceWorker.ready;
  await registration.showNotification(title, {
    body,
    icon: "/favicon.ico",
    tag: "expiry-alert",
  });
}
