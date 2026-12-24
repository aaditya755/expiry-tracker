import {
  createSession,
  recordFailure,
  tooManyFailures,
  verifyPassword,
} from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { ApiError, handle, readJson } from "@/lib/server/http";
import { parseEmail } from "@/lib/server/validation";
import { User } from "@/types";

export function POST(req: Request) {
  return handle(async () => {
    const body = await readJson(req);
    const email = parseEmail(body);
    const password = typeof body.password === "string" ? body.password : "";
    if (password.length > 200) throw new ApiError(400, "Password is too long.");

    // Counted per email and address, so a stranger cannot lock someone out.
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim();
    const key = `${email}|${ip ?? ""}`;
    if (await tooManyFailures(key)) {
      throw new ApiError(429, "Too many attempts. Try again in 15 minutes.");
    }

    const db = await getDb();
    const [row] = await db.query<User & { hash: string }>(
      "SELECT id, name, email, password_hash AS hash FROM users WHERE email = $1",
      [email]
    );
    if (!(await verifyPassword(password, row?.hash))) {
      await recordFailure(key);
      throw new ApiError(401, "Wrong email or password.");
    }

    await createSession(row.id);
    return { user: { id: row.id, name: row.name, email: row.email } };
  });
}
