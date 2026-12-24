import "server-only";
import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/session-cookie";
import { User } from "@/types";
import { getDb } from "./db";

const SESSION_DAYS = 30;
const KEY_LENGTH = 64;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, KEY_LENGTH, (err, key) =>
      err ? reject(err) : resolve(key)
    )
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

// Verified against when the email is unknown, so that response time does not
// reveal which emails have accounts.
const DUMMY_HASH = `${"0".repeat(32)}:${"0".repeat(KEY_LENGTH * 2)}`;

export async function verifyPassword(
  password: string,
  stored: string | undefined
): Promise<boolean> {
  const [salt, key] = (stored ?? DUMMY_HASH).split(":");
  const actual = await derive(password, Buffer.from(salt, "hex"));
  return timingSafeEqual(actual, Buffer.from(key, "hex")) && Boolean(stored);
}

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string): Promise<void> {
  const db = await getDb();
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await db.query("DELETE FROM sessions WHERE expires_at < now()");
  await db.query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
    [hashToken(token), userId, expires.toISOString()]
  );

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    // Vercel is always HTTPS. `next start` on a laptop or LAN is plain HTTP.
    secure: Boolean(process.env.VERCEL),
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.query("DELETE FROM sessions WHERE token_hash = $1", [
      hashToken(token),
    ]);
  }
  jar.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const [user] = await db.query<User>(
    `SELECT u.id, u.name, u.email
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hashToken(token)]
  );
  return user ?? null;
}

const MAX_FAILURES = 10;

export async function tooManyFailures(key: string): Promise<boolean> {
  const db = await getDb();
  const [row] = await db.query<{ count: number }>(
    `SELECT count(*)::int AS count FROM login_failures
      WHERE key = $1 AND created_at > now() - interval '15 minutes'`,
    [key]
  );
  return row.count >= MAX_FAILURES;
}

export async function recordFailure(key: string): Promise<void> {
  const db = await getDb();
  await db.query(
    "DELETE FROM login_failures WHERE created_at < now() - interval '15 minutes'"
  );
  await db.query("INSERT INTO login_failures (key) VALUES ($1)", [key]);
}
