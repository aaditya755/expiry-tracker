import { createSession, hashPassword, verifyPassword } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { ApiError, handleAuthed, readJson } from "@/lib/server/http";
import { parseNewPassword } from "@/lib/server/validation";

export function PUT(req: Request) {
  return handleAuthed(async (user) => {
    const body = await readJson(req);
    const current =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    if (current.length > 200) throw new ApiError(400, "Password is too long.");
    const next = parseNewPassword(body.newPassword);

    const db = await getDb();
    const [row] = await db.query<{ hash: string }>(
      "SELECT password_hash AS hash FROM users WHERE id = $1",
      [user.id]
    );
    if (!(await verifyPassword(current, row?.hash))) {
      throw new ApiError(400, "Your current password is wrong.");
    }

    await db.query("UPDATE users SET password_hash = $2 WHERE id = $1", [
      user.id,
      await hashPassword(next),
    ]);
    // Sign out every other device, then keep this one signed in.
    await db.query("DELETE FROM sessions WHERE user_id = $1", [user.id]);
    await createSession(user.id);
    return { ok: true };
  });
}
