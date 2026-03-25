import { Product } from "@/types";

const STORAGE_KEY = "expiry_guard_products";

export function getProducts(): Product[] {
  if (typeof window === "undefined") return [];
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return [];
  try {
    return JSON.parse(data) as Product[];
  } catch {
    return [];
  }
}

export function saveProduct(product: Product): void {
  const products = getProducts();
  products.push(product);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

export function updateProduct(updated: Product): void {
  const products = getProducts();
  const index = products.findIndex((p) => p.id === updated.id);
  if (index !== -1) {
    products[index] = updated;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  }
}

export function deleteProduct(id: string): void {
  const products = getProducts();
  const filtered = products.filter((p) => p.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}