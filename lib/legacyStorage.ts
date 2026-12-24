import { Product, ProductInput, PRODUCT_CATEGORIES, STORAGE_LOCATIONS } from "@/types";

// Before accounts existed, products were saved only in the browser.
const STORAGE_KEY = "expiry_guard_products";

export function getLegacyProducts(): ProductInput[] {
  let saved: unknown;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(saved)) return [];

  return (saved as Partial<Product>[])
    .filter((p) => p?.name?.trim() && p.expiryDate)
    .map((p) => ({
      name: p.name!,
      brand: p.brand ?? "",
      category: (PRODUCT_CATEGORIES as string[]).includes(p.category ?? "")
        ? p.category!
        : "Other",
      expiryDate: p.expiryDate!,
      quantity: p.quantity && p.quantity > 0 ? p.quantity : 1,
      unit: p.unit ?? "",
      location: STORAGE_LOCATIONS.includes(p.location ?? "") ? p.location! : "",
      barcode: p.barcode ?? "",
    }));
}

export function clearLegacyProducts(): void {
  localStorage.removeItem(STORAGE_KEY);
}
