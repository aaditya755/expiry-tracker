import { getDb } from "@/lib/server/db";
import { handleAuthed, readJson } from "@/lib/server/http";
import { parseSettings } from "@/lib/server/validation";
import { AppSettings } from "@/types";

const COLUMNS = `notifications_enabled AS "notificationsEnabled",
  days_before_expiry AS "daysBeforeExpiry", default_location AS "defaultLocation"`;

export function GET() {
  return handleAuthed(async (user) => {
    const db = await getDb();
    const [settings] = await db.query<AppSettings>(
      `SELECT ${COLUMNS} FROM users WHERE id = $1`,
      [user.id]
    );
    return { settings };
  });
}

export function PUT(req: Request) {
  return handleAuthed(async (user) => {
    const input = parseSettings(await readJson(req));
    const db = await getDb();
    const [settings] = await db.query<AppSettings>(
      `UPDATE users SET notifications_enabled = $2, days_before_expiry = $3,
         default_location = $4 WHERE id = $1 RETURNING ${COLUMNS}`,
      [
        user.id,
        input.notificationsEnabled,
        input.daysBeforeExpiry,
        input.defaultLocation,
      ]
    );
    return { settings };
  });
}
