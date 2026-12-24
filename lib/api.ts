import { AppSettings, PackDetails, Product, ProductInput, User } from "@/types";

export class ApiRequestError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function errorMessage(err: unknown): string {
  return err instanceof ApiRequestError
    ? err.message
    : "Could not reach the server. Check your connection and try again.";
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // The session ended, for example after a password change elsewhere.
    if (res.status === 401 && !path.startsWith("/api/auth/")) {
      window.location.assign("/login");
    }
    throw new ApiRequestError(
      res.status,
      data.error ?? "Something went wrong. Please try again."
    );
  }
  return data as T;
}

export interface BarcodeResult {
  found: boolean;
  name?: string;
  brand?: string;
  category?: string;
}

export const api = {
  signup: (body: { name: string; email: string; password: string }) =>
    request<{ user: User }>("POST", "/api/auth/signup", body),
  login: (body: { email: string; password: string }) =>
    request<{ user: User }>("POST", "/api/auth/login", body),
  logout: () => request("POST", "/api/auth/logout"),
  me: () => request<{ user: User }>("GET", "/api/auth/me"),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    request("PUT", "/api/auth/password", body),

  listProducts: () => request<{ products: Product[] }>("GET", "/api/products"),
  getProduct: (id: string) =>
    request<{ product: Product }>("GET", `/api/products/${id}`),
  createProduct: (body: ProductInput) =>
    request<{ product: Product }>("POST", "/api/products", body),
  updateProduct: (id: string, body: ProductInput) =>
    request<{ product: Product }>("PUT", `/api/products/${id}`, body),
  deleteProduct: (id: string) => request("DELETE", `/api/products/${id}`),
  deleteAllProducts: () => request("DELETE", "/api/products"),
  importProducts: (products: ProductInput[]) =>
    request<{ imported: number }>("POST", "/api/products/import", { products }),

  getSettings: () => request<{ settings: AppSettings }>("GET", "/api/settings"),
  saveSettings: (body: AppSettings) =>
    request<{ settings: AppSettings }>("PUT", "/api/settings", body),

  lookupBarcode: (code: string) =>
    request<BarcodeResult>("GET", `/api/barcode/${encodeURIComponent(code)}`),
  packReaderEnabled: () => request<{ enabled: boolean }>("GET", "/api/pack-photo"),
  readPack: (image: string) =>
    request<{ details: PackDetails }>("POST", "/api/pack-photo", { image }),
};
