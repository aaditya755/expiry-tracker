import { handleAuthed, readJson } from "@/lib/server/http";
import { deleteProduct, getProduct, updateProduct } from "@/lib/server/products";
import { parseProduct } from "@/lib/server/validation";

type Context = RouteContext<"/api/products/[id]">;

export function GET(_req: Request, ctx: Context) {
  return handleAuthed(async (user) => {
    const { id } = await ctx.params;
    return { product: await getProduct(user.id, id) };
  });
}

export function PUT(req: Request, ctx: Context) {
  return handleAuthed(async (user) => {
    const { id } = await ctx.params;
    const input = parseProduct(await readJson(req));
    return { product: await updateProduct(user.id, id, input) };
  });
}

export function DELETE(_req: Request, ctx: Context) {
  return handleAuthed(async (user) => {
    const { id } = await ctx.params;
    await deleteProduct(user.id, id);
    return { ok: true };
  });
}
