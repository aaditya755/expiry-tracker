"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { clearLegacyProducts, getLegacyProducts } from "@/lib/legacyStorage";

/**
 * Offers to move products saved in this browser into the account. Rendered
 * only after products have loaded, so localStorage is always available.
 */
export default function ImportBanner({ onImported }: { onImported: () => void }) {
  const [saved, setSaved] = useState(getLegacyProducts);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");

  if (!saved.length) return null;

  async function handleImport() {
    setImporting(true);
    setError("");
    try {
      await api.importProducts(saved);
      clearLegacyProducts();
      setSaved([]);
      onImported();
    } catch (err) {
      setError(errorMessage(err));
      setImporting(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl p-4 mb-6 shadow-sm border border-amber-200">
      <p className="text-[#1C2B3A] font-semibold text-sm">
        {saved.length} {saved.length === 1 ? "product is" : "products are"} saved
        only in this browser
      </p>
      <button
        onClick={handleImport}
        disabled={importing}
        className="mt-3 bg-[#F5A623] text-white text-sm font-bold px-4 py-2 rounded-full disabled:opacity-60"
      >
        {importing ? "Moving..." : "Move to my account"}
      </button>
      {error && <p className="text-red-500 text-xs mt-2">{error}</p>}
    </div>
  );
}
