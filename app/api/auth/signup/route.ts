import { createSession, hashPassword } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { ApiError, handle, readJson } from "@/lib/server/http";
import { parseEmail, parseName, parseNewPassword } from "@/lib/server/validation";
import { User } from "@/types";

export function POST(req: Request) {
  return handle(async () => {
    const body = await readJson(req);
    const name = parseName(body);
    const email = parseEmail(body);
    const password = parseNewPassword(body.password);

    const db = await getDb();
    const [user] = await db.query<User>(
      `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING RETURNING id, name, email`,
      [name, email, await hashPassword(password)]
    );
    if (!user) {
      throw new ApiError(409, "An account with this email already exists.");
    }

    await createSession(user.id);
    return { user };
  });
}
