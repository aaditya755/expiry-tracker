import type { ProductCategory } from "@/types";

// Checked in order, so storage type (frozen, canned) wins over food type.
const RULES: [RegExp, ProductCategory][] = [
  [/(^|-)(frozen|ice-cream)/, "Frozen"],
  [/(^|-)(canned|tinned)/, "Canned"],
  [/(^|-)(spice|masala|condiment|seasoning|salts?$)/, "Spices"],
  [/(^|-)(snack|biscuit|cookie|chips|crisps|chocolate|cand(y|ies)|confection)/, "Snacks"],
  [/(^|-)(plant-based-milk|beverage|drink|juice|waters?(-|$)|coffee|teas?(-|$)|soda)/, "Beverages"],
  [/(^|-)(dair(y|ies)|milk|cheese|yogh?urt|paneer|ghee)/, "Dairy"],
  [/(^|-)(cereal|grain|pulse|legume|lentil|rice|flour|pasta|noodle|bread|oat)/, "Grains & Pulses"],
];

/** Maps Open Food Facts tags such as "en:frozen-foods" to an app category. */
export function categoryFromTags(tags: string[]): ProductCategory {
  // Many real-world items carry the umbrella tag "plant-based-foods-and-beverages".
  const names = tags
    .map((tag) => tag.replace(/^\w+:/, ""))
    .filter((name) => !name.endsWith("foods-and-beverages"));
  for (const [pattern, category] of RULES) {
    if (names.some((name) => pattern.test(name))) return category;
  }
  return "Other";
}
