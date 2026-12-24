"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { errorMessage } from "@/lib/api";
import { ProductInput, PRODUCT_CATEGORIES, STORAGE_LOCATIONS } from "@/types";
import BottomNav from "@/components/BottomNav";

interface Props {
  title: string;
  subtitle: string;
  initial: Partial<ProductInput>;
  active: "home" | "products";
  onSave: (product: ProductInput) => Promise<void>;
}

export default function ProductForm({
  title,
  subtitle,
  initial,
  active,
  onSave,
}: Props) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: initial.name ?? "",
    brand: initial.brand ?? "",
    category: initial.category || "Other",
    expiryDate: initial.expiryDate ?? "",
    quantity: String(initial.quantity ?? 1),
    unit: initial.unit ?? "",
    location: initial.location ?? "",
    barcode: initial.barcode ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.expiryDate) {
      setError("Please enter product name and expiry date!");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onSave({ ...form, quantity: Number(form.quantity) });
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FDFAF5] pb-24">
      {/* Header */}
      <div className="bg-[#1C2B3A] px-5 pt-12 pb-6">
        <p className="text-[#F5A623] text-xs font-mono tracking-widest uppercase mb-1">
          ExpiryGuard
        </p>
        <h1 className="text-white text-2xl font-bold">{title}</h1>
        <p className="text-slate-400 text-sm mt-1">
          {subtitle}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="px-4 mt-6 space-y-4">
        {/* Name */}
        <div>
          <label htmlFor="name" className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
            Product Name *
          </label>
          <input
            id="name"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="e.g. Amul Milk"
            className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#F5A623]"
          />
        </div>

        {/* Brand */}
        <div>
          <label htmlFor="brand" className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
            Brand (optional)
          </label>
          <input
            id="brand"
            name="brand"
            value={form.brand}
            onChange={handleChange}
            placeholder="e.g. Amul"
            className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#F5A623]"
          />
        </div>

        {/* Category */}
        <div>
          <label htmlFor="category" className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
            Category *
          </label>
          <select
            id="category"
            name="category"
            value={form.category}
            onChange={handleChange}
            className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#F5A623]"
          >
            {PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Expiry Date */}
        <div>
          <label htmlFor="expiryDate" className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
            Expiry Date *
          </label>
          <input
            id="expiryDate"
            name="expiryDate"
            type="date"
            value={form.expiryDate}
            onChange={handleChange}
            className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#F5A623]"
          />
        </div>

        {/* Quantity and Unit */}
        <div className="flex gap-3">
          <div className="flex-1">
            <label htmlFor="quantity" className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
              Quantity
            </label>
            <input
              id="quantity"
              name="quantity"
              type="number"
              min="0"
              step="any"
              value={form.quantity}
              onChange={handleChange}
              className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#F5A623]"
            />
          </div>
          <div className="flex-1">
            <label htmlFor="unit" className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
              Unit (optional)
            </label>
            <input
              id="unit"
              name="unit"
              value={form.unit}
              onChange={handleChange}
              placeholder="e.g. kg, L, pcs"
              className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#F5A623]"
            />
          </div>
        </div>

        {/* Location */}
        <div>
          <label htmlFor="location" className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
            Storage Location
          </label>
          <select
            id="location"
            name="location"
            value={form.location}
            onChange={handleChange}
            className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#F5A623]"
          >
            <option value="">Select location</option>
            {STORAGE_LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p role="alert" className="text-red-500 text-sm">
            {error}
          </p>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={saving}
          className="disabled:opacity-60 w-full bg-[#F5A623] text-white font-bold text-base py-4 rounded-2xl shadow-md active:scale-95 transition-transform mt-2"
        >
          {saving ? "Saving..." : "Save Product"}
        </button>

        <button
          type="button"
          onClick={() => router.back()}
          className="w-full bg-slate-100 text-slate-500 font-semibold text-base py-4 rounded-2xl active:scale-95 transition-transform"
        >
          Cancel
        </button>
      </form>

      <BottomNav active={active} />
    </div>
  );
}
