import { findExpiryDate } from "./packText.ts";

export interface PackCode {
  barcode: string;
  expiryDate: string;
}

/**
 * Reads the square codes on some packs, mostly medicines, that hold the expiry
 * date as well as the product number. Returns null for other square codes,
 * such as links to a company's website.
 */
export function parsePackCode(text: string): PackCode | null {
  const gs1 = text.startsWith("http") ? fromLink(text) : fromElements(text);
  const expiryDate = gs1.expiry ? fromGs1Date(gs1.expiry) : null;
  if (gs1.product && expiryDate) {
    return { barcode: gs1.product.replace(/^0(?=\d{13}$)/, ""), expiryDate };
  }

  // Indian medicine codes are often plain text such as "Exp. Date: 05/2027".
  if (!text.startsWith("http") && /EXP/i.test(text)) {
    const date = findExpiryDate(text);
    if (date) return { barcode: text.match(/(?<!\d)\d{13,14}(?!\d)/)?.[0].replace(/^0(?=\d{13}$)/, "") ?? "", expiryDate: date };
  }
  return null;
}

interface Gs1 {
  product?: string;
  expiry?: string;
}

/** "https://id.gs1.org/01/08901234567890?17=270531" */
function fromLink(text: string): Gs1 {
  return {
    product: text.match(/\/01\/(\d{14})(?!\d)/)?.[1],
    expiry: text.match(/[?&/]17[=/](\d{6})(?!\d)/)?.[1],
  };
}

/** "(01)08901234567890(17)270531(10)AB12", with or without the brackets. */
function fromElements(text: string): Gs1 {
  if (text.includes("(01)")) {
    return {
      product: text.match(/\(01\)(\d{14})/)?.[1],
      expiry: text.match(/\(17\)(\d{6})/)?.[1],
    };
  }

  const fixed: Record<string, number> = { "01": 14, "11": 6, "13": 6, "15": 6, "17": 6 };
  const values: Record<string, string> = {};
  for (const part of text.replace(/^\][A-Za-z]\d/, "").split("\x1d")) {
    let rest = part;
    while (rest) {
      const id = rest.slice(0, 2);
      const length = fixed[id];
      // Other fields, such as the batch, run to the next separator.
      if (!length) break;
      const value = rest.slice(2, 2 + length);
      if (!/^\d+$/.test(value) || value.length !== length) break;
      values[id] = value;
      rest = rest.slice(2 + length);
    }
  }
  return { product: values["01"], expiry: values["17"] };
}

/** "270531" is 31 May 2027, and day 00 means the end of the month. */
function fromGs1Date(value: string): string | null {
  const [, year, month, day] = value.match(/(\d\d)(\d\d)(\d\d)/)!;
  return findExpiryDate(
    day === "00" ? `${month}/20${year}` : `${day}/${month}/20${year}`
  );
}
