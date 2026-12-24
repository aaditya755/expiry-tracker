"use client";

import Link from "next/link";
import { getDaysRemaining, getExpiryStatus } from "@/lib/utils";
import { useProducts } from "@/lib/useProducts";
import ExpiryBadge from "@/components/ExpiryBadge";
import BottomNav from "@/components/BottomNav";
import ImportBanner from "@/components/ImportBanner";
import PageStatus from "@/components/PageStatus";

export default function Dashboard() {
  const { products, error, reload } = useProducts();

  if (!products) {
    return <PageStatus error={error} onRetry={reload} active="home" />;
  }

  const expired = products.filter((p) => getDaysRemaining(p.expiryDate) < 0);
  const expiringSoon = products.filter((p) => {
    const d = getDaysRemaining(p.expiryDate);
    return d >= 0 && d <= 7;
  });
  const safe = products.filter((p) => getDaysRemaining(p.expiryDate) > 7);

  const urgentProducts = [...products].sort(
    (a, b) => getDaysRemaining(a.expiryDate) - getDaysRemaining(b.expiryDate)
  );

  const topUrgent = urgentProducts.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#FDFAF5] pb-24">
      {/* Header */}
      <div className="bg-[#1C2B3A] px-5 pt-12 pb-6">
        <p className="text-[#F5A623] text-xs font-mono tracking-widest uppercase mb-1">
          ExpiryGuard
        </p>
        <h1 className="text-white text-2xl font-bold leading-tight">
          Your Kitchen <br />
          Safety Dashboard
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
      </div>

      <div className="px-4 mt-4">
        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-red-100 flex flex-col items-center">
            <span className="text-3xl font-bold text-red-500 font-mono">
              {expired.length}
            </span>
            <span className="text-[10px] text-red-400 font-semibold uppercase tracking-wide mt-1 text-center">
              Expired
            </span>
            <div className="w-6 h-1 bg-red-400 rounded-full mt-2" />
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm border border-amber-100 flex flex-col items-center">
            <span className="text-3xl font-bold text-amber-500 font-mono">
              {expiringSoon.length}
            </span>
            <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-wide mt-1 text-center">
              Soon
            </span>
            <div className="w-6 h-1 bg-amber-400 rounded-full mt-2" />
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm border border-green-100 flex flex-col items-center">
            <span className="text-3xl font-bold text-green-600 font-mono">
              {safe.length}
            </span>
            <span className="text-[10px] text-green-500 font-semibold uppercase tracking-wide mt-1 text-center">
              Safe
            </span>
            <div className="w-6 h-1 bg-green-500 rounded-full mt-2" />
          </div>
        </div>

        <ImportBanner onImported={reload} />

        {/* Quick Add CTA */}
        <Link href="/add">
          <div className="bg-[#F5A623] rounded-2xl p-4 flex items-center justify-between mb-6 shadow-md active:scale-95 transition-transform">
            <div>
              <p className="text-white font-bold text-base">Add a Product</p>
              <p className="text-orange-100 text-xs mt-0.5">
                Manually enter expiry date
              </p>
            </div>
            <div className="bg-white/20 rounded-full w-10 h-10 flex items-center justify-center">
              <span className="text-white text-xl font-bold">+</span>
            </div>
          </div>
        </Link>

        {/* Urgent Items */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[#1C2B3A] font-bold text-lg">
              ⚠️ Needs Attention
            </h2>
            <Link href="/products">
              <span className="text-[#F5A623] text-sm font-semibold">
                See all →
              </span>
            </Link>
          </div>

          {products.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center shadow-sm border border-slate-100">
              <div className="text-4xl mb-3">🛒</div>
              <p className="text-slate-500 font-semibold">No products yet</p>
              <p className="text-slate-400 text-sm mt-1">
                Add items from your kitchen or scan a barcode
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {topUrgent.map((product) => {
                const status = getExpiryStatus(product.expiryDate);
                const borderColor =
                  status === "expired"
                    ? "border-red-200"
                    : status === "warning"
                    ? "border-amber-200"
                    : "border-green-100";
                const dotColor =
                  status === "expired"
                    ? "bg-red-400"
                    : status === "warning"
                    ? "bg-amber-400"
                    : "bg-green-400";

                return (
                  <Link
                    key={product.id}
                    href={`/products/${product.id}/edit`}
                    className={`bg-white rounded-2xl p-4 shadow-sm border ${borderColor} flex items-center justify-between`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-2.5 h-2.5 rounded-full ${dotColor} flex-shrink-0`} />
                      <div>
                        <p className="font-semibold text-[#1C2B3A] text-sm leading-tight">
                          {product.name}
                        </p>
                        <p className="text-slate-400 text-xs mt-0.5">
                          {product.category}
                          {product.location ? ` • ${product.location}` : ""}
                        </p>
                      </div>
                    </div>
                    <ExpiryBadge expiryDate={product.expiryDate} />
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Tip Banner */}
        <div className="bg-[#1C2B3A] rounded-2xl p-4 mt-4">
          <p className="text-[#F5A623] text-xs font-mono tracking-wide uppercase mb-1">
            💡 Daily Tip
          </p>
          <p className="text-slate-300 text-sm">
            Store grains and pulses in airtight containers away from moisture to
            extend shelf life.
          </p>
        </div>
      </div>

      <BottomNav active="home" />
    </div>
  );
}
