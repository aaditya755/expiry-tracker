export interface ProductInput {
  name: string;
  brand: string;
  category: string;
  expiryDate: string;
  quantity: number;
  unit: string;
  location: string;
  barcode: string;
}

export interface Product extends ProductInput {
  id: string;
  createdAt: string;
}

/** What a pack photo shows. Empty text means it could not be read. */
export type PackDetails = Pick<
  ProductInput,
  "name" | "brand" | "category" | "expiryDate"
>;

export type ExpiryStatus = "expired" | "warning" | "safe";

export type ProductCategory =
  | "Dairy"
  | "Grains & Pulses"
  | "Snacks"
  | "Beverages"
  | "Spices"
  | "Medicines"
  | "Personal Care"
  | "Frozen"
  | "Canned"
  | "Other";

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  "Dairy",
  "Grains & Pulses",
  "Snacks",
  "Beverages",
  "Spices",
  "Medicines",
  "Personal Care",
  "Frozen",
  "Canned",
  "Other",
];

export const STORAGE_LOCATIONS = [
  "Fridge",
  "Freezer",
  "Pantry",
  "Cabinet",
  "Medicine Box",
  "Bathroom",
  "Other",
];

export interface AppSettings {
  notificationsEnabled: boolean;
  daysBeforeExpiry: number;
  defaultLocation: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
}
