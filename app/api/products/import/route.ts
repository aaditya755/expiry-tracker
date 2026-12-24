import { ApiError, handleAuthed, readJson } from "@/lib/server/http";
import { createProducts } from "@/lib/server/products";
import { parseProduct } from "@/lib/server/validation";

/** Takes in products that an earlier version saved in the browser. */
export function POST(req: Request) {
  return handleAuthed(async (user) => {
    const { products } = await readJson(req);
    if (!Array.isArray(products) || !products.length || products.length > 1000) {
      throw new ApiError(400, "Send between 1 and 1000 products.");
    }
    const saved = await createProducts(
      user.id,
      products.map((product) => parseProduct(product ?? {}))
    );
    return { imported: saved.length };
  });
}
