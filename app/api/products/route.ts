import { handleAuthed, readJson } from "@/lib/server/http";
import {
  createProducts,
  deleteAllProducts,
  listProducts,
} from "@/lib/server/products";
import { parseProduct } from "@/lib/server/validation";

export function GET() {
  return handleAuthed(async (user) => ({
    products: await listProducts(user.id),
  }));
}

export function POST(req: Request) {
  return handleAuthed(async (user) => {
    const input = parseProduct(await readJson(req));
    const [product] = await createProducts(user.id, [input]);
    return { product };
  });
}

export function DELETE() {
  return handleAuthed(async (user) => {
    await deleteAllProducts(user.id);
    return { ok: true };
  });
}
