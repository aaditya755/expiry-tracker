import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";

type Row = Record<string, unknown>;

export interface Db {
  query<T = Row>(text: string, params?: unknown[]): Promise<T[]>;
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    email text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    notifications_enabled boolean NOT NULL DEFAULT false,
    days_before_expiry integer NOT NULL DEFAULT 3,
    default_location text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);
  CREATE TABLE IF NOT EXISTS login_failures (
    key text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS login_failures_key_idx ON login_failures(key, created_at);
  CREATE TABLE IF NOT EXISTS products (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    brand text NOT NULL DEFAULT '',
    category text NOT NULL,
    expiry_date date NOT NULL,
    quantity double precision NOT NULL DEFAULT 1,
    unit text NOT NULL DEFAULT '',
    location text NOT NULL DEFAULT '',
    barcode text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS products_user_id_idx ON products(user_id, expiry_date);
  -- Details a user has saved for a barcode, kept after the product is deleted.
  CREATE TABLE IF NOT EXISTS known_barcodes (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    barcode text NOT NULL,
    name text NOT NULL,
    brand text NOT NULL,
    category text NOT NULL,
    PRIMARY KEY (user_id, barcode)
  );
  CREATE TABLE IF NOT EXISTS photo_reads (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now()
  );
`;

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;

  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 5 });
    pool.on("error", (err) => console.error("Idle database client error", err));
    // Several server instances can start at once, so take a lock while
    // creating tables. Statements sent together run in one transaction.
    await pool.query(`SELECT pg_advisory_xact_lock(748201); ${SCHEMA}`);
    return {
      query: async <T>(text: string, params?: unknown[]) =>
        (await pool.query(text, params)).rows as T[],
    };
  }

  if (process.env.VERCEL) {
    throw new Error(
      "DATABASE_URL is not set. Connect a Postgres database to this Vercel project."
    );
  }

  // No database configured: use an embedded Postgres stored in ./.data
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = path.join(process.cwd(), ".data", "db");
  mkdirSync(dir, { recursive: true });
  const db = await PGlite.create(dir);
  await db.exec(SCHEMA);
  return {
    query: async <T>(text: string, params?: unknown[]) =>
      (await db.query(text, params)).rows as T[],
  };
}

// Kept on globalThis so hot reloads in development reuse one connection.
const store = globalThis as unknown as { __expiryDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!store.__expiryDb) {
    store.__expiryDb = connect().catch((err) => {
      store.__expiryDb = undefined;
      throw err;
    });
  }
  return store.__expiryDb;
}
