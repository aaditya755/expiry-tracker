import { destroySession } from "@/lib/server/auth";
import { handle } from "@/lib/server/http";

export function POST() {
  return handle(async () => {
    await destroySession();
    return { ok: true };
  });
}
