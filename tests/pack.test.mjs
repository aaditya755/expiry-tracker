import assert from "node:assert/strict";
import { test } from "node:test";
import { parsePackCode } from "../lib/packCode.ts";
import { describePack } from "../lib/packName.ts";
import { findExpiryDate } from "../lib/packText.ts";

const CASES = [
  ["EXP 12/05/2027", "2027-05-12"],
  ["EXP. DATE: 12-05-27", "2027-05-12"],
  // Common mistakes of the text reader.
  ["EXP 21/12127", "2027-12-21"],
  ["PKD:28/122026 BEST BEFORE 12 MONTHS", "2027-12-28"],
  ["EXP 06:06:27", "2027-06-06"],
  ["EXP 06706727", "2027-06-06"],
  ["CARE 06706727", null],
  ["EXP05/2027", "2027-05-31"],
  ["EXP. M2.2027", null],
  ["PRO: 02/01/2027\nBEST BEFORE H01S FROM PACKAGING", null],
  ["PD: 02/01/2026\nBEST BEFORE 12 M0NTHS", "2027-01-02"],
  ["PD: 02/01/2026\nMONTHS", null],
  ["USE BY 09 0CT 2028", "2028-10-09"],
  ["PACKED AT 10:11:28", null],
  ["Expiry: 12.05.2027", "2027-05-12"],
  ["USE BY 12 MAY 2027", "2027-05-12"],
  ["USE BY 12MAY27", "2027-05-12"],
  ["BEST BEFORE MAY 2027", "2027-05-31"],
  ["EXP 02/2028", "2028-02-29"],
  ["EXP.: FEB.27", "2027-02-28"],
  ["USE BY 2027-05-12", "2027-05-12"],
  ["MFG 12/05/26 EXP 11/05/27", "2027-05-11"],
  ["MFD:\nEXP:\nMRP Rs. 45.00\n01/03/26\n28/02/27", "2027-02-28"],
  ["PKD 15/03/26 BEST BEFORE 9 MONTHS FROM PACKAGING", "2026-12-15"],
  ["BEST BEFORE 6 MONTHS FROM MANUFACTURE\nMFG DATE 31/08/26", "2027-02-28"],
  ["PKD 01/12/26 USE WITHIN 45 DAYS", "2027-01-15"],
  ["EXP O5/2O27 B.NO L123", "2027-05-31"],
  ["EXP 1Z/O5/27", "2027-05-12"],
  ["MFG 12/05/26", null],
  ["Net weight 500 g. MRP 45.00", null],
  ["EXP 45/19/2027", null],
  ["Vitamin B12 and iron", null],
];

for (const [text, expected] of CASES) {
  test(`expiry in ${JSON.stringify(text)}`, () => {
    assert.equal(findExpiryDate(text), expected);
  });
}

test("square codes with a product number and expiry", () => {
  const expected = { barcode: "8901234567894", expiryDate: "2027-05-31" };
  for (const text of [
    "(01)08901234567894(17)270531(10)AB12",
    "010890123456789417270531" + "10AB12\x1d21XYZ",
    "0108901234567894" + "10AB12\x1d17270500",
    "https://id.gs1.org/01/08901234567894/10/AB12?17=270531",
    "GTIN 08901234567894 Brand: Dolo 650 Batch: AB12 Mfg Date: 06/2025 Exp Date: 05/2027",
  ]) {
    assert.deepEqual(parsePackCode(text), expected, text);
  }
});

test("other square codes are ignored", () => {
  for (const text of ["https://example.com/offer?17=5", "WIN A PRIZE", "0117"]) {
    assert.equal(parsePackCode(text), null, text);
  }
});

const line = (text, height, top = 0, confidence = 0.98) => ({ text, height, top, confidence });

test("names a product from the text on its pack", () => {
  assert.deepEqual(
    describePack([line("HEIN", 79, 217), line("TOMATO", 67, 357), line("KETCHUP", 48, 437), line("570ml-650g", 41, 700)]),
    { name: "Heinz Tomato Ketchup", brand: "Heinz", category: "", sure: true }
  );
});

test("is not sure of a product when the brand or the name is missing", () => {
  assert.equal(describePack([line("OREO", 200)]).sure, false);
  assert.equal(describePack([line("CLASSIC", 120)]).sure, false);
  assert.equal(describePack([]).name, "");
});

test("does not take other pack text for a brand", () => {
  assert.equal(describePack([line("BATCH", 40), line("Mrs", 40)]).brand, "");
});
