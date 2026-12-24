"use client";

import { useState } from "react";
import { useProducts } from "@/lib/useProducts";
import { PRODUCT_CATEGORIES } from "@/types";
import ProductCard from "@/components/ProductCard";
import BottomNav from "@/components/BottomNav";
import PageStatus from "@/components/PageStatus";

export default function ProductsPage() {
  const { products, setProducts, error, reload } = useProducts();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  if (!products) {
    return <PageStatus error={error} onRetry={reload} active="products" />;
  }

  function handleDelete(id: string) {
    setProducts((prev) => prev && prev.filter((p) => p.id !== id));
  }

  const query = search.trim().toLowerCase();
  const filtered = products
    .filter((p) => `${p.name} ${p.brand}`.toLowerCase().includes(query))
    .filter((p) => filter === "All" || p.category === filter);

  return (
    <div className="min-h-screen bg-[#FDFAF5] pb-24">
      {/* Header */}
      <div className="bg-[#1C2B3A] px-5 pt-12 pb-6">
        <p className="text-[#F5A623] text-xs font-mono tracking-widest uppercase mb-1">
          ExpiryGuard
        </p>
        <h1 className="text-white text-2xl font-bold">All Products</h1>
        <p className="text-slate-400 text-sm mt-1">
          {products.length} items tracked
        </p>
      </div>

      <div className="px-4 mt-4 space-y-4">
        {/* Search */}
        <input
          type="text"
          placeholder="🔍 Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#F5A623]"
        />

        {/* Category Filter */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <button
            onClick={() => setFilter("All")}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
              filter === "All"
                ? "bg-[#F5A623] text-white"
                : "bg-white text-slate-500 border border-slate-200"
            }`}
          >
            All
          </button>
          {PRODUCT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                filter === cat
                  ? "bg-[#F5A623] text-white"
                  : "bg-white text-slate-500 border border-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Products List */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center shadow-sm border border-slate-100">
            <div className="text-4xl mb-3">📦</div>
            <p className="text-slate-500 font-semibold">No products found</p>
            <p className="text-slate-400 text-sm mt-1">
              Try a different search or category
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      <BottomNav active="products" />
    </div>
  );
}
