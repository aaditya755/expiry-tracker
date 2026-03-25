"use client";

import { useEffect, useState } from "react";
import BottomNav from "@/components/BottomNav";
import { getProducts } from "@/lib/storage";

export default function SettingsPage() {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [productCount, setProductCount] = useState(0);

  useEffect(() => {
    const products = getProducts();
    setProductCount(products.length);

    const storedPref = localStorage.getItem("notifications");
    if (storedPref !== null) {
      setNotificationsEnabled(storedPref === "true");
    }
  }, []);

  const toggleNotifications = () => {
    const newValue = !notificationsEnabled;
    setNotificationsEnabled(newValue);
    localStorage.setItem("notifications", String(newValue));
  };

  const clearAllProducts = () => {
    if (confirm("Are you sure you want to delete all products?")) {
      localStorage.removeItem("products");
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen pb-20 px-4 pt-6 text-white">
      <h1 className="text-xl font-bold mb-4">Settings</h1>

      {/* Notification Toggle */}
      <div className="bg-white/10 p-4 rounded-xl mb-4">
        <div className="flex justify-between items-center">
          <span>Expiry Notifications</span>
          <button
            onClick={toggleNotifications}
            className={`w-12 h-6 rounded-full flex items-center px-1 ${
              notificationsEnabled ? "bg-green-500" : "bg-gray-500"
            }`}
          >
            <div
              className={`w-4 h-4 bg-white rounded-full transform transition ${
                notificationsEnabled ? "translate-x-6" : ""
              }`}
            />
          </button>
        </div>
        <p className="text-xs opacity-70 mt-2">
          Get alerts before products expire
        </p>
      </div>

      {/* Stats */}
      <div className="bg-white/10 p-4 rounded-xl mb-4">
        <p>Total Products</p>
        <p className="text-2xl font-bold">{productCount}</p>
      </div>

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

      {/* ✅ FIXED LINE */}
      <BottomNav active="settings" />
    </div>
  );
}