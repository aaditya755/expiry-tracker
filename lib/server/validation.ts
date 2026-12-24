import "server-only";
import { AppSettings, PRODUCT_CATEGORIES, ProductInput, STORAGE_LOCATIONS } from "@/types";
import { ApiError } from "./http";

type Body = Record<string, unknown>;

function text(body: Body, field: string, label: string, max = 120): string {
  const value = body[field] ?? "";
  if (typeof value !== "string") throw new ApiError(400, `${label} is invalid.`);
  // Postgres text columns cannot hold NUL characters.
  const trimmed = value.replaceAll("\0", "").trim();
  if (trimmed.length > max) {
    throw new ApiError(400, `${label} must be ${max} characters or fewer.`);
  }
  return trimmed;
}

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1900") return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function parseProduct(body: Body): ProductInput {
  const name = text(body, "name", "Product name");
  if (!name) throw new ApiError(400, "Please enter a product name.");

  const expiryDate = text(body, "expiryDate", "Expiry date");
  if (!isRealDate(expiryDate)) {
    throw new ApiError(400, "Please enter a valid expiry date.");
  }

  const category = text(body, "category", "Category") || "Other";
  if (!(PRODUCT_CATEGORIES as string[]).includes(category)) {
    throw new ApiError(400, "Please choose a category from the list.");
  }

  const location = text(body, "location", "Location");
  if (location && !STORAGE_LOCATIONS.includes(location)) {
    throw new ApiError(400, "Please choose a location from the list.");
  }

  const quantity = body.quantity ?? 1;
  if (typeof quantity !== "number" || !(quantity > 0 && quantity <= 1_000_000)) {
    throw new ApiError(400, "Quantity must be more than 0.");
  }

  return {
    name,
    category,
    expiryDate,
    quantity,
    location,
    brand: text(body, "brand", "Brand"),
    unit: text(body, "unit", "Unit", 20),
    barcode: text(body, "barcode", "Barcode", 64),
  };
}

export function parseEmail(body: Body): string {
  const email = text(body, "email", "Email", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, "Please enter a valid email address.");
  }
  return email;
}

export function parseName(body: Body): string {
  const name = text(body, "name", "Name", 80);
  if (!name) throw new ApiError(400, "Please enter your name.");
  return name;
}

export function parseNewPassword(value: unknown): string {
  if (typeof value !== "string" || value.length < 8) {
    throw new ApiError(400, "Password must be at least 8 characters.");
  }
  if (value.length > 200) throw new ApiError(400, "Password is too long.");
  return value;
}

export function parseSettings(body: Body): AppSettings {
  const { notificationsEnabled, daysBeforeExpiry } = body;
  if (typeof notificationsEnabled !== "boolean") {
    throw new ApiError(400, "Notification setting is invalid.");
  }
  if (
    typeof daysBeforeExpiry !== "number" ||
    !Number.isInteger(daysBeforeExpiry) ||
    daysBeforeExpiry < 1 ||
    daysBeforeExpiry > 60
  ) {
    throw new ApiError(400, "Alert days must be between 1 and 60.");
  }
  const defaultLocation = text(body, "defaultLocation", "Default location");
  if (defaultLocation && !STORAGE_LOCATIONS.includes(defaultLocation)) {
    throw new ApiError(400, "Please choose a location from the list.");
  }
  return { notificationsEnabled, daysBeforeExpiry, defaultLocation };
}
