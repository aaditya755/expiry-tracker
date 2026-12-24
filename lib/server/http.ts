import "server-only";
import { User } from "@/types";
import { getCurrentUser } from "./auth";

/** An error whose message is safe to show to the user. */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "Invalid request body.");
  }
  return body as Record<string, unknown>;
}

export async function handle(fn: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json(await fn());
  } catch (err) {
    if (err instanceof ApiError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    console.error(err);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}

/** Like `handle`, but answers 401 unless the request has a valid session. */
export function handleAuthed(
  fn: (user: User) => Promise<unknown>
): Promise<Response> {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) throw new ApiError(401, "Please sign in.");
    return fn(user);
  });
}
