"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveProduct } from "@/lib/storage";
import { generateId } from "@/lib/utils";
import { PRODUCT_CATEGORIES, STORAGE_LOCATIONS } from "@/types";
import BottomNav from "@/components/BottomNav";

export default function AddProduct() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    brand: "",
    category: "Other",
    expiryDate: "",
    quantity: "1",
    unit: "",
    location: "",
  });

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit() {
    if (!form.name || !form.expiryDate) {
      alert("Please enter product name and expiry date!");
      return;
    }

    saveProduct({
      id: generateId(),
      name: form.name,
      brand: form.brand,
      category: form.category,
      expiryDate: form.expiryDate,
      quantity: Number(form.quantity),
      unit: form.unit,
      location: form.location,
      createdAt: new Date().toISOString(),
    });

    router.push("/");
  }

  return (
    <div className="min-h-screen bg-[#FDFAF5] pb-24">
      {/* Header */}
      <div className="bg-[#1C2B3A] px-5 pt-12 pb-6">
        <p className="text-[#F5A623] text-xs font-mono tracking-widest uppercase mb-1">
          ExpiryGuard
        </p>
        <h1 className="text-white text-2xl font-bold">Add Product</h1>
        <p className="text-slate-400 text-sm mt-1">
          Enter product details below
        </p>
      </div>

      <div className="px-4 mt-6 space-y-4">
        {/* Name */}
        <div>
          <label className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
            Product Name *
          </label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="e.g. Amul Milk"
            className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#F5A623]"
          />
        </div>

        {/* Brand */}
        <div>
          <label className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
            Brand (optional)
          </label>
          <input
            name="brand"
            value={form.brand}
            onChange={handleChange}
            placeholder="e.g. Amul"
            className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#F5A623]"
          />
        </div>

        {/* Category */}
        <div>
          <label className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
            Category *
          </label>
          <select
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
          <label className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
            Expiry Date *
          </label>
          <input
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
            <label className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
              Quantity
            </label>
            <input
              name="quantity"
              type="number"
              min="1"
              value={form.quantity}
              onChange={handleChange}
              className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#F5A623]"
            />
          </div>
          <div className="flex-1">
            <label className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
              Unit (optional)
            </label>
            <input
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
          <label className="text-[#1C2B3A] font-semibold text-sm mb-1 block">
            Storage Location
          </label>
          <select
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

        {/* Submit Button */}
        <button
          onClick={handleSubmit}
          className="w-full bg-[#F5A623] text-white font-bold text-base py-4 rounded-2xl shadow-md active:scale-95 transition-transform mt-2"
        >
          Save Product
        </button>

        <button
          onClick={() => router.back()}
          className="w-full bg-slate-100 text-slate-500 font-semibold text-base py-4 rounded-2xl active:scale-95 transition-transform"
        >
          Cancel
        </button>
      </div>

      <BottomNav active="home" />
    </div>
  );
}