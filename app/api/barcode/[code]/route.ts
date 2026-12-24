import { categoryFromTags } from "@/lib/categories";
import { brandFromBarcode } from "@/lib/companyPrefixes";
import { ApiError, handleAuthed } from "@/lib/server/http";
import { findKnownBarcode } from "@/lib/server/products";

const BASE_URL =
  process.env.OPEN_FOOD_FACTS_URL || "https://world.openfoodfacts.org";

interface LookupResponse {
  status?: number;
  product?: {
    product_type?: string;
    product_name?: string;
    product_name_en?: string;
    generic_name?: string;
    brands?: string;
    categories_tags?: string[];
  };
}

export function GET(_req: Request, ctx: RouteContext<"/api/barcode/[code]">) {
  return handleAuthed(async (user) => {
    const { code } = await ctx.params;
    if (!/^\d{6,14}$/.test(code)) {
      throw new ApiError(400, "Barcodes have 6 to 14 digits.");
    }

    const known = await findKnownBarcode(user.id, code);
    if (known) return { found: true, ...known };

    let data: LookupResponse;
    try {
      const res = await fetch(
        `${BASE_URL}/api/v2/product/${code}.json?product_type=all&fields=product_type,product_name,product_name_en,generic_name,brands,categories_tags`,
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
    if (!data.status || !product) {
      return { found: false, brand: brandFromBarcode(code) };
    }
    return {
      found: true,
      name:
        product.product_name ||
        product.product_name_en ||
        product.generic_name ||
        "",
      brand: product.brands?.split(",")[0].trim() || brandFromBarcode(code),
      category:
        product.product_type === "beauty"
          ? "Personal Care"
          : categoryFromTags(product.categories_tags ?? []),
    };
  });
}
