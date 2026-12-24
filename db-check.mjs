// Temporary: five checks against the connected database, run inside a Vercel
// preview build because the connection string is only readable there.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import pg from "pg";
const RUN = `dbtest-${Date.now()}`, B = "http://127.0.0.1:4010";
const say = (s) => console.log("DBCHECK " + s);
let server;
async function start() {
  server = spawn("node_modules/.bin/next", ["start", "-p", "4010"], { stdio: "inherit", detached: true });
  for (let i = 0; i < 60; i++) { try { await fetch(B + "/login"); return; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  throw new Error("server did not start");
}
const stop = async () => { try { process.kill(-server.pid); } catch {} await new Promise((r) => setTimeout(r, 1500)); };
function client() { let cookie = ""; return async (method, path, body) => {
  const res = await fetch(B + path, { method, headers: { cookie, "content-type": "application/json" }, body: body && JSON.stringify(body) });
  const set = res.headers.get("set-cookie"); if (set) cookie = set.split(";")[0];
  return { status: res.status, data: await res.json().catch(() => null) }; }; }
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
say("database: Postgres " + (await db.query("show server_version")).rows[0].server_version + ", neon host: " + /neon\.tech/.test(process.env.DATABASE_URL));
let failed = 0, n = 0;
const test = async (name, fn) => { n++; const t = Date.now(); try { await fn(); say(`PASS ${n} ${name} (${Date.now() - t} ms)`); } catch (e) { failed++; say(`FAIL ${n} ${name}: ${e.message}`); } };
const email = (x) => `${RUN}-${x}@example.com`, password = "test " + RUN;
const milk = { name: "Test Milk", brand: "Amul", category: "Dairy", expiryDate: "2030-02-28", quantity: 1.5, unit: "L", location: "Fridge", barcode: "8901262010016" };
const a = client(), b = client(); let id;
await start();
try {
  await test("a new account is saved and can sign in", async () => {
    assert.equal((await a("POST", "/api/auth/signup", { name: "A", email: email("a"), password })).status, 200);
    assert.equal((await db.query("select count(*)::int c from users where email=$1", [email("a")])).rows[0].c, 1);
    assert.equal((await client()("POST", "/api/auth/login", { email: email("a"), password })).status, 200);
    assert.equal((await client()("POST", "/api/auth/login", { email: email("a"), password: "no" })).status, 401);
  });
  await test("a scanned product is saved in the database exactly", async () => {
    const r = await a("POST", "/api/products", milk); assert.equal(r.status, 200); id = r.data.product.id;
    const row = (await db.query("select name,barcode,quantity,expiry_date::text d from products where id=$1", [id])).rows[0];
    assert.deepEqual(row, { name: "Test Milk", barcode: "8901262010016", quantity: 1.5, d: "2030-02-28" });
  });
  await test("an edit is still there after the server restarts", async () => {
    assert.equal((await a("PUT", `/api/products/${id}`, { ...milk, quantity: 3 })).status, 200);
    await stop(); await start();
    const r = await a("GET", `/api/products/${id}`); assert.equal(r.status, 200); assert.equal(r.data.product.quantity, 3);
  });
  await test("another account cannot see or delete it", async () => {
    assert.equal((await b("POST", "/api/auth/signup", { name: "B", email: email("b"), password })).status, 200);
    assert.deepEqual((await b("GET", "/api/products")).data.products, []);
    assert.equal((await b("DELETE", `/api/products/${id}`)).status, 404);
    assert.equal((await a("GET", `/api/products/${id}`)).status, 200);
  });
  await test("settings are saved and deleting removes the row", async () => {
    const s = { notificationsEnabled: true, daysBeforeExpiry: 7, defaultLocation: "Pantry" };
    await a("PUT", "/api/settings", s); assert.deepEqual((await a("GET", "/api/settings")).data.settings, s);
    assert.equal((await a("DELETE", `/api/products/${id}`)).status, 200);
    assert.equal((await db.query("select count(*)::int c from products where id=$1", [id])).rows[0].c, 0);
  });
  for (const code of ["3017624010701", "8901058000290", "8901262010016", "5449000000996"]) {
    const r = await a("GET", `/api/barcode/${code}`); say(`LOOKUP ${code} ${r.status} ${JSON.stringify(r.data)}`);
  }
} finally {
  await stop();
  const gone = await db.query("delete from users where email like $1", [RUN + "-%@example.com"]);
  say(`cleaned up ${gone.rowCount} test accounts; accounts left: ${(await db.query("select count(*)::int c from users")).rows[0].c}`);
  await db.end();
}
say(failed ? `${failed} FAILED` : "all passed");
