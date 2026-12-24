import { getDb } from "@/lib/server/db";
import { ApiError, handleAuthed, readJson } from "@/lib/server/http";
import { packReaderEnabled, readPack } from "@/lib/server/packReader";

// Each photo costs the app's owner credits, and anyone can create an account,
// so there is a limit for one person and one for everybody together.
const DAILY_LIMIT_PER_USER = 40;
const DAILY_LIMIT_TOTAL = 300;

const MAX_IMAGE_LENGTH = 3_000_000;

export function GET() {
  return handleAuthed(async () => ({ enabled: packReaderEnabled() }));
}

export function POST(req: Request) {
  return handleAuthed(async (user) => {
    if (!packReaderEnabled()) {
      throw new ApiError(503, "The photo reader is not set up.");
    }
    const { image } = await readJson(req);
    if (
      typeof image !== "string" ||
      image.length > MAX_IMAGE_LENGTH ||
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(image)
    ) {
      throw new ApiError(400, "Please choose a smaller photo.");
    }

    const db = await getDb();
    await db.query("DELETE FROM photo_reads WHERE created_at < now() - interval '1 day'");
    const [used] = await db.query<{ mine: number; total: number }>(
      `SELECT count(*) FILTER (WHERE user_id = $1)::int AS mine,
              count(*)::int AS total FROM photo_reads`,
      [user.id]
    );
    if (used.mine >= DAILY_LIMIT_PER_USER || used.total >= DAILY_LIMIT_TOTAL) {
      throw new ApiError(429, "The photo limit for today is reached.");
    }
    await db.query("INSERT INTO photo_reads (user_id) VALUES ($1)", [user.id]);

    return { details: await readPack(image) };
  });
}
