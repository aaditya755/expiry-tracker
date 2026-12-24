import "server-only";
import { Product, ProductInput } from "@/types";
import { getDb } from "./db";
import { ApiError } from "./http";

const COLUMNS = `id, name, brand, category, expiry_date::text AS "expiryDate",
  quantity, unit, location, barcode, created_at AS "createdAt"`;

const values = (p: ProductInput) => [
  p.name,
  p.brand,
  p.category,
  p.expiryDate,
  p.quantity,
  p.unit,
  p.location,
  p.barcode,
];

const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function requireId(id: string) {
  if (!UUID.test(id)) throw new ApiError(404, "Product not found.");
}

export async function listProducts(userId: string): Promise<Product[]> {
  const db = await getDb();
  return db.query<Product>(
    `SELECT ${COLUMNS} FROM products WHERE user_id = $1
      ORDER BY expiry_date, created_at`,
    [userId]
  );
}

export async function getProduct(userId: string, id: string): Promise<Product> {
  requireId(id);
  const db = await getDb();
  const [product] = await db.query<Product>(
    `SELECT ${COLUMNS} FROM products WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  if (!product) throw new ApiError(404, "Product not found.");
  return product;
}

/** Inserts all products in one statement, so either all are saved or none. */
export async function createProducts(
  userId: string,
  products: ProductInput[]
): Promise<Product[]> {
  const params: unknown[] = [userId];
  const rows = products.map((product) => {
    const slots = values(product).map((value) => `$${params.push(value)}`);
    return `($1, ${slots.join(", ")})`;
  });
  const db = await getDb();
  const saved = await db.query<Product>(
    `INSERT INTO products
       (user_id, name, brand, category, expiry_date, quantity, unit, location, barcode)
     VALUES ${rows.join(", ")} RETURNING ${COLUMNS}`,
    params
  );
  await rememberBarcodes(saved);
  return saved;
}

export async function updateProduct(
  userId: string,
  id: string,
  input: ProductInput
): Promise<Product> {
  requireId(id);
  const db = await getDb();
  const [product] = await db.query<Product>(
    `UPDATE products SET name = $3, brand = $4, category = $5, expiry_date = $6,
        quantity = $7, unit = $8, location = $9, barcode = $10
      WHERE id = $1 AND user_id = $2 RETURNING ${COLUMNS}`,
    [id, userId, ...values(input)]
  );
  if (!product) throw new ApiError(404, "Product not found.");
  await rememberBarcodes([product]);
  return product;
}

export async function deleteProduct(userId: string, id: string) {
  requireId(id);
  const db = await getDb();
  const deleted = await db.query(
    "DELETE FROM products WHERE id = $1 AND user_id = $2 RETURNING id",
    [id, userId]
  );
  if (!deleted.length) throw new ApiError(404, "Product not found.");
}

export async function deleteAllProducts(userId: string) {
  const db = await getDb();
  await db.query("DELETE FROM products WHERE user_id = $1", [userId]);
}

/** Lets the next scan of the same barcode fill in what the user saved. */
async function rememberBarcodes(products: Product[]) {
  const ids = products.filter((p) => p.barcode).map((p) => p.id);
  if (!ids.length) return;
  const db = await getDb();
  await db.query(
    `INSERT INTO known_barcodes (user_id, barcode, name, brand, category)
     SELECT DISTINCT ON (barcode) user_id, barcode, name, brand, category
       FROM products WHERE id = ANY($1::uuid[])
     ON CONFLICT (user_id, barcode) DO UPDATE SET
       name = excluded.name, brand = excluded.brand, category = excluded.category`,
    [ids]
  );
}

export async function findKnownBarcode(userId: string, barcode: string) {
  const db = await getDb();
  const [known] = await db.query<
    Pick<ProductInput, "name" | "brand" | "category">
  >(
    `SELECT name, brand, category FROM known_barcodes
      WHERE user_id = $1 AND barcode = $2`,
    [userId, barcode]
  );
  return known;
}
