export interface Product {
  id: string;
  name: string;
  brand?: string;
  category: string;
  expiryDate: string;
  quantity: number;
  unit?: string;
  location?: string;
  barcode?: string;
  imageUrl?: string;
  createdAt: string;
}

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

export interface NotificationPreference {
  enabled: boolean;
  daysBeforeExpiry: number;
  time: string;
}

export interface AppSettings {
  notifications: NotificationPreference;
  defaultLocation: string;
  currency: "INR" | "USD";
}