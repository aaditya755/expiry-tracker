import { handleAuthed } from "@/lib/server/http";

export function GET() {
  return handleAuthed(async (user) => ({ user }));
}
