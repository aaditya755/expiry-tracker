import { categoryFromTags } from "@/lib/categories";
import { ApiError, handleAuthed } from "@/lib/server/http";

const BASE_URL =
  process.env.OPEN_FOOD_FACTS_URL || "https://world.openfoodfacts.org";

interface LookupResponse {
  status?: number;
  product?: {
    product_name?: string;
    brands?: string;
    categories_tags?: string[];
  };
}

export function GET(_req: Request, ctx: RouteContext<"/api/barcode/[code]">) {
  return handleAuthed(async () => {
    const { code } = await ctx.params;
    if (!/^\d{6,14}$/.test(code)) {
      throw new ApiError(400, "Barcodes have 6 to 14 digits.");
    }

    let data: LookupResponse;
    try {
      const res = await fetch(
        `${BASE_URL}/api/v2/product/${code}.json?fields=product_name,brands,categories_tags`,
        {
          headers: { "User-Agent": "ExpiryGuard/1.0" },
          signal: AbortSignal.timeout(8000),
        }
      );
      // Unknown barcodes come back as a 404 with a JSON body.
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`);
      data = await res.json();
    } catch (err) {
      console.error("Barcode lookup failed", err);
      throw new ApiError(502, "The product lookup is not available right now.");
    }

    const product = data.product;
    if (!data.status || !product) return { found: false };
    return {
      found: true,
      name: product.product_name ?? "",
      brand: product.brands?.split(",")[0].trim() ?? "",
      category: categoryFromTags(product.categories_tags ?? []),
    };
  });
}
