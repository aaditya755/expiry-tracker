"use client";

import { useCallback, useEffect, useState } from "react";
import BottomNav from "@/components/BottomNav";
import PageStatus from "@/components/PageStatus";
import { api, errorMessage } from "@/lib/api";
import {
  AlertPermission,
  alertPermission,
  requestAlertPermission,
} from "@/lib/notifications";
import { AppSettings, STORAGE_LOCATIONS, User } from "@/types";

const CARD = "bg-white/10 p-4 rounded-xl mb-4";
const FIELD =
  "bg-[#1C2B3A] border border-white/20 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#F5A623]";

const PERMISSION_HELP: Partial<Record<AlertPermission, string>> = {
  denied:
    "Notifications are blocked for this site. Allow them in your browser settings.",
  unsupported: "This browser does not support notifications.",
};

interface PageData {
  user: User;
  productCount: number;
}

export default function SettingsPage() {
  const [data, setData] = useState<PageData | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [permission, setPermission] = useState<AlertPermission>("default");
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      Promise.all([api.me(), api.getSettings(), api.listProducts()]).then(
        ([{ user }, { settings }, { products }]) => {
          setPermission(alertPermission());
          setSettings(settings);
          setData({ user, productCount: products.length });
        },
        (err) => setLoadError(errorMessage(err))
      ),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  if (!data || !settings) {
    return <PageStatus error={loadError} onRetry={load} active="settings" />;
  }

  const saved = settings;

  async function save(change: Partial<AppSettings>) {
    const next = { ...saved, ...change };
    setError("");
    setSettings(next);
    try {
      await api.saveSettings(next);
    } catch (err) {
      setSettings(saved);
      setError(errorMessage(err));
    }
  }

  async function toggleNotifications() {
    if (!saved.notificationsEnabled) {
      setPermission(await requestAlertPermission());
    }
    await save({ notificationsEnabled: !saved.notificationsEnabled });
  }

  async function clearAllProducts() {
    if (!confirm("Are you sure you want to delete all products?")) return;
    setError("");
    try {
      await api.deleteAllProducts();
      setData((prev) => prev && { ...prev, productCount: 0 });
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function signOut() {
    setError("");
    try {
      await api.logout();
      window.location.assign("/login");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="min-h-screen pb-24 px-4 pt-6 text-white bg-[#1C2B3A]">
      <h1 className="text-xl font-bold mb-4">Settings</h1>

      {error && (
        <p role="alert" className="bg-red-500/20 p-4 rounded-xl mb-4 text-sm">
          {error}
        </p>
      )}

      {/* Account */}
      <div className={`${CARD} flex justify-between items-center gap-3`}>
        <div className="min-w-0">
          <p className="font-semibold truncate">{data.user.name}</p>
          <p className="text-xs opacity-70 truncate">{data.user.email}</p>
        </div>
        <button
          onClick={signOut}
          className="bg-white/10 px-4 py-2 rounded text-sm flex-shrink-0"
        >
          Sign out
        </button>
      </div>

      {/* Notification Toggle */}
      <div className={CARD}>
        <div className="flex justify-between items-center">
          <span>Expiry Notifications</span>
          <button
            role="switch"
            aria-checked={settings.notificationsEnabled}
            aria-label="Expiry Notifications"
            onClick={toggleNotifications}
            className={`w-12 h-6 rounded-full flex items-center px-1 ${
              settings.notificationsEnabled ? "bg-green-500" : "bg-gray-500"
            }`}
          >
            <div
              className={`w-4 h-4 bg-white rounded-full transform transition ${
                settings.notificationsEnabled ? "translate-x-6" : ""
              }`}
            />
          </button>
        </div>
        <p className="text-xs opacity-70 mt-2">
          Get an alert once a day, when you have the app open
        </p>

        {settings.notificationsEnabled && (
          <>
            <label className="flex justify-between items-center mt-4 text-sm">
              Alert me before expiry
              <select
                value={settings.daysBeforeExpiry}
                onChange={(e) =>
                  save({ daysBeforeExpiry: Number(e.target.value) })
                }
                className={FIELD}
              >
                {[1, 3, 7, 14, 30].map((days) => (
                  <option key={days} value={days}>
                    {days} {days === 1 ? "day" : "days"}
                  </option>
                ))}
              </select>
            </label>
            {permission === "default" ? (
              <button
                onClick={async () => setPermission(await requestAlertPermission())}
                className="mt-3 text-sm text-[#F5A623] font-semibold"
              >
                Allow notifications on this device
              </button>
            ) : (
              PERMISSION_HELP[permission] && (
                <p className="mt-3 text-xs text-amber-300">
                  {PERMISSION_HELP[permission]}
                </p>
              )
            )}
          </>
        )}
      </div>

      {/* Default location */}
      <div className={CARD}>
        <label className="flex justify-between items-center">
          Default Location
          <select
            value={settings.defaultLocation}
            onChange={(e) => save({ defaultLocation: e.target.value })}
            className={FIELD}
          >
            <option value="">None</option>
            {STORAGE_LOCATIONS.map((location) => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs opacity-70 mt-2">Filled in for new products</p>
      </div>

      {/* Stats */}
      <div className={CARD}>
        <p>Total Products</p>
        <p className="text-2xl font-bold">{data.productCount}</p>
      </div>

      <PasswordCard />

      {/* Danger Zone */}
      <div className="bg-red-500/20 p-4 rounded-xl">
        <h2 className="font-semibold mb-2">Danger Zone</h2>
        <button
          onClick={clearAllProducts}
          className="bg-red-600 px-4 py-2 rounded w-full"
        >
          Clear All Products
        </button>
      </div>

      <BottomNav active="settings" />
    </div>
  );
}

function PasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setMessage("Password changed. Other devices were signed out.");
    } catch (err) {
      setMessage(errorMessage(err));
    }
    setBusy(false);
  }

  return (
    <form onSubmit={handleSubmit} className={`${CARD} space-y-3`}>
      <h2>Change Password</h2>
      <input
        type="password"
        aria-label="Current password"
        placeholder="Current password"
        autoComplete="current-password"
        required
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
        className={`${FIELD} w-full`}
      />
      <input
        type="password"
        aria-label="New password"
        placeholder="New password (at least 8 characters)"
        autoComplete="new-password"
        required
        minLength={8}
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        className={`${FIELD} w-full`}
      />
      <button
        type="submit"
        disabled={busy}
        className="bg-white/10 px-4 py-2 rounded text-sm disabled:opacity-60"
      >
        Update password
      </button>
      {message && (
        <p role="status" className="text-xs opacity-80">
          {message}
        </p>
      )}
    </form>
  );
}
