/**
 * Barcodes start with a number that belongs to the company. For products the
 * database does not know, this still gives the brand. Only companies that sell
 * under one main name are listed.
 */
const BRANDS: Record<string, string> = {
  "8901058": "Nestlé",
  "8901063": "Britannia",
  "8901262": "Amul",
  "8901719": "Parle",
};

export function brandFromBarcode(barcode: string): string {
  return BRANDS[barcode.slice(0, 7)] ?? "";
}
