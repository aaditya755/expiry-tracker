// End-to-end checks of the API. Start the app first, then run `npm test`.
// Set BASE_URL to test somewhere other than http://localhost:3000.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { before, test } from "node:test";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const PASSWORD = "correct horse";

/** A small client that keeps its own session cookie, like one browser. */
function client() {
  let cookie = "";
  return async (method, path, body) => {
    const res = await fetch(BASE + path, {
      method,
      redirect: "manual",
      headers: { cookie, "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const data = await res.json().catch(() => null);
    return { status: res.status, data, setCookie: set, headers: res.headers };
  };
}

const newEmail = () => `${randomUUID()}@example.com`;

async function signedIn() {
  const call = client();
  const email = newEmail();
  const res = await call("POST", "/api/auth/signup", {
    name: "Test",
    email,
    password: PASSWORD,
  });
  assert.equal(res.status, 200);
  return { call, email };
}

const milk = {
  name: "Milk",
  brand: "Amul",
  category: "Dairy",
  expiryDate: "2030-02-28",
  quantity: 1.5,
  unit: "L",
  location: "Fridge",
  barcode: "8901262010016",
};

let alice, bob;
before(async () => {
  alice = await signedIn();
  bob = await signedIn();
});

test("signed-out visitors are sent to /login and get 401 from the API", async () => {
  const call = client();
  for (const page of ["/", "/add", "/scan", "/products", "/settings"]) {
    const res = await call("GET", page);
    assert.equal(res.status, 307, page);
    assert.match(res.headers.get("location"), /\/login$/);
  }
  for (const path of ["products", "settings", "auth/me", "barcode/12345678"]) {
    assert.equal((await call("GET", `/api/${path}`)).status, 401, path);
  }
  assert.equal((await call("DELETE", "/api/products")).status, 401);
});

test("sign-up validates input and refuses a duplicate email", async () => {
  const call = client();
  const signup = (over) =>
    call("POST", "/api/auth/signup", {
      name: "A",
      email: newEmail(),
      password: PASSWORD,
      ...over,
    });
  assert.equal((await signup({ email: "nope" })).status, 400);
  assert.equal((await signup({ password: "short" })).status, 400);
  assert.equal((await signup({ name: " " })).status, 400);
  assert.equal((await signup({ email: alice.email.toUpperCase() })).status, 409);
});

test("sign-in, sign-out and an httpOnly cookie", async () => {
  const call = client();
  const wrong = await call("POST", "/api/auth/login", {
    email: alice.email,
    password: "wrong",
  });
  assert.equal(wrong.status, 401);

  const ok = await call("POST", "/api/auth/login", {
    email: alice.email,
    password: PASSWORD,
  });
  assert.equal(ok.status, 200);
  assert.match(ok.setCookie, /HttpOnly/i);
  assert.match(ok.setCookie, /SameSite=lax/i);
  assert.equal((await call("GET", "/api/auth/me")).data.user.email, alice.email);

  await call("POST", "/api/auth/logout");
  assert.equal((await call("GET", "/api/auth/me")).status, 401);
});

test("sign-in is blocked after ten wrong passwords", async () => {
  const { email } = await signedIn();
  const call = client();
  for (let i = 0; i < 10; i++) {
    const res = await call("POST", "/api/auth/login", { email, password: "x" });
    assert.equal(res.status, 401);
  }
  const res = await call("POST", "/api/auth/login", { email, password: PASSWORD });
  assert.equal(res.status, 429);
});

test("products can be added, read, edited and deleted", async () => {
  const { call } = alice;
  const added = await call("POST", "/api/products", milk);
  assert.equal(added.status, 200);
  const { id, createdAt, ...fields } = added.data.product;
  assert.deepEqual(fields, milk);
  assert.ok(createdAt);

  const edited = await call("PUT", `/api/products/${id}`, { ...milk, quantity: 3 });
  assert.equal(edited.data.product.quantity, 3);
  const read = await call("GET", `/api/products/${id}`);
  assert.equal(read.data.product.quantity, 3);

  assert.equal((await call("DELETE", `/api/products/${id}`)).status, 200);
  assert.equal((await call("GET", `/api/products/${id}`)).status, 404);
});

test("invalid products are refused", async () => {
  for (const over of [
    { name: "" },
    { expiryDate: "2030-02-30" },
    { expiryDate: "" },
    { quantity: 0 },
    { quantity: "2" },
    { category: "Nope" },
    { location: "Moon" },
  ]) {
    const res = await alice.call("POST", "/api/products", { ...milk, ...over });
    assert.equal(res.status, 400, JSON.stringify(over));
  }
});

test("one account cannot see or change another account's products", async () => {
  const { data } = await alice.call("POST", "/api/products", milk);
  const path = `/api/products/${data.product.id}`;
  assert.equal((await bob.call("GET", path)).status, 404);
  assert.equal((await bob.call("PUT", path, milk)).status, 404);
  assert.equal((await bob.call("DELETE", path)).status, 404);
  assert.deepEqual((await bob.call("GET", "/api/products")).data.products, []);

  await bob.call("DELETE", "/api/products");
  assert.equal((await alice.call("GET", path)).status, 200);
});

test("a saved barcode is remembered, even after the product is deleted", async () => {
  const { call } = await signedIn();
  const barcode = "8900000000018";
  const added = await call("POST", "/api/products", { ...milk, barcode });
  const id = added.data.product.id;
  await call("PUT", `/api/products/${id}`, { ...milk, barcode, name: "Curd" });
  await call("DELETE", `/api/products/${id}`);

  const found = await call("GET", `/api/barcode/${barcode}`);
  assert.deepEqual(found.data, {
    found: true,
    name: "Curd",
    brand: "Amul",
    category: "Dairy",
  });
  // Another account does not get these details.
  const other = await bob.call("GET", `/api/barcode/${barcode}`);
  assert.notEqual(other.data.name, "Curd");
});

test("the brand is filled in from the company number for unknown products", async () => {
  const { data } = await alice.call("GET", "/api/barcode/8901058842722");
  assert.equal(data.brand, "Nestlé");
});

test("pack photos need an account, a real image and stay within the limit", async () => {
  assert.equal((await client()("POST", "/api/pack-photo", {})).status, 401);
  const { enabled } = (await alice.call("GET", "/api/pack-photo")).data;
  const bad = await alice.call("POST", "/api/pack-photo", {
    image: "https://example.com/a.jpg",
  });
  assert.equal(bad.status, enabled ? 400 : 503);
});

test("import saves everything or nothing, and clear removes it all", async () => {
  const { call } = await signedIn();
  const bad = await call("POST", "/api/products/import", {
    products: [milk, { ...milk, name: "" }],
  });
  assert.equal(bad.status, 400);
  assert.equal((await call("GET", "/api/products")).data.products.length, 0);

  const good = await call("POST", "/api/products/import", { products: [milk, milk] });
  assert.equal(good.data.imported, 2);
  await call("DELETE", "/api/products");
  assert.equal((await call("GET", "/api/products")).data.products.length, 0);
});

test("settings are saved per account", async () => {
  const settings = {
    notificationsEnabled: true,
    daysBeforeExpiry: 7,
    defaultLocation: "Pantry",
  };
  assert.equal((await alice.call("PUT", "/api/settings", settings)).status, 200);
  assert.deepEqual((await alice.call("GET", "/api/settings")).data.settings, settings);
  assert.equal(
    (await bob.call("GET", "/api/settings")).data.settings.notificationsEnabled,
    false
  );
  const bad = await alice.call("PUT", "/api/settings", {
    ...settings,
    daysBeforeExpiry: 0,
  });
  assert.equal(bad.status, 400);
});

test("changing the password signs out other devices", async () => {
  const { call, email } = await signedIn();
  const other = client();
  await other("POST", "/api/auth/login", { email, password: PASSWORD });

  const change = (currentPassword) =>
    call("PUT", "/api/auth/password", { currentPassword, newPassword: "new password" });
  assert.equal((await change("wrong")).status, 400);
  assert.equal((await change(PASSWORD)).status, 200);

  assert.equal((await call("GET", "/api/auth/me")).status, 200);
  assert.equal((await other("GET", "/api/auth/me")).status, 401);
  const old = await other("POST", "/api/auth/login", { email, password: PASSWORD });
  assert.equal(old.status, 401);
});
