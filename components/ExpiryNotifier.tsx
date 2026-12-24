"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { api } from "@/lib/api";
import { alertPermission, buildAlert, showAlert } from "@/lib/notifications";

const CHECK_EVERY = 60 * 60 * 1000;

async function check() {
  if (alertPermission() !== "granted") return;

  const { user } = await api.me();
  const key = `expiry_alert_day:${user.id}`;
  const today = new Date().toDateString();
  if (localStorage.getItem(key) === today) return;

  const { settings } = await api.getSettings();
  if (!settings.notificationsEnabled) return;

  const { products } = await api.listProducts();
  const alert = buildAlert(products, settings.daysBeforeExpiry);
  if (!alert) return;

  localStorage.setItem(key, today);
  await showAlert(alert.title, alert.body);
}

/** Shows one expiry alert a day while the app is open. */
export default function ExpiryNotifier() {
  const pathname = usePathname();
  const signedOut = pathname === "/login" || pathname === "/signup";

  useEffect(() => {
    if (signedOut) return;
    // Alerts are an extra: a failed check is simply retried next time.
    const run = () => check().catch(() => {});
    run();
    const timer = setInterval(run, CHECK_EVERY);
    return () => clearInterval(timer);
  }, [signedOut]);

  return null;
}
