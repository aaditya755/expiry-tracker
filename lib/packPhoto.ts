import { PackDetails } from "@/types";
import { api } from "./api";
import { drawView, openPhoto, Picture, View } from "./barcodeViews";
import { describePack } from "./packName";
import { findExpiryDate, mentionsDate } from "./packText";
import { readLines } from "./textReader";
import { getDaysRemaining } from "./utils";

const PHOTO_SIZE = 1600;
// Very large logos are easier to find in a smaller picture.
const SMALLER_SIZES = [800, 450];
// "joined" is for dates printed as dots, "sharpened" for slight blur.
const DATE_VIEWS: View[] = ["joined", "sharpened"];
// Dots run together better in a smaller picture.
const SMALL_DOTS_SIZE = 1000;

// Hardly any food or medicine is sold with more than five years left.
const MAX_DAYS = 5 * 365;

function readView(picture: Picture, view: View) {
  const canvas = document.createElement("canvas");
  const frame = drawView(view, picture, canvas);
  canvas.getContext("2d")!.putImageData(frame, 0, 0);
  return readLines(canvas);
}

/**
 * Digits are easy to misread, so two views must agree on the date, or only one
 * date may turn up and it must be a likely one.
 */
async function readDate(
  file: File,
  picture: Picture,
  plain: { text: string }[]
): Promise<string | null> {
  const tries = [
    async () => plain,
    ...DATE_VIEWS.map((view) => () => readView(picture, view)),
    async () => readView(await openPhoto(file, SMALL_DOTS_SIZE), "joined"),
  ];
  const seen = new Set<string>();
  for (const read of tries) {
    const lines = await read();
    const date = findExpiryDate(lines.map((line) => line.text).join("\n"));
    if (date && seen.has(date)) return date;
    if (date) seen.add(date);
  }
  if (seen.size !== 1) return null;
  const [only] = seen;
  const days = getDaysRemaining(only);
  return days >= 0 && days <= MAX_DAYS ? only : null;
}

/** Reads the printed expiry date on the device. The photo is not uploaded. */
export async function readExpiryPhoto(file: File): Promise<string | null> {
  const picture = await openPhoto(file, PHOTO_SIZE);
  return readDate(file, picture, await readView(picture, "plain"));
}

/**
 * Reads what the product is on the device. `sure` is false when the brand or
 * the product could not be made out.
 */
export async function readPackPhoto(
  file: File,
  knownBrand: string
): Promise<{ details: PackDetails; sure: boolean }> {
  const picture = await openPhoto(file, PHOTO_SIZE);
  const lines = await readView(picture, "plain");
  let best = describePack(lines, knownBrand);
  for (const size of SMALLER_SIZES) {
    if (best.sure) break;
    const smaller = await readView(await openPhoto(file, size), "plain");
    const next = describePack(smaller, knownBrand);
    if (next.sure || (!best.brand && next.brand) || !best.name) best = next;
  }
  const { sure, ...product } = best;
  // The front rarely shows a date, so look closer only if there is a sign of one.
  const text = lines.map((line) => line.text).join("\n");
  const expiryDate = mentionsDate(text) ? await readDate(file, picture, lines) : null;
  return { details: { ...product, expiryDate: expiryDate ?? "" }, sure };
}

/** Sends a smaller copy of the photo to the server, where AI reads it. */
export async function askAi(file: File): Promise<PackDetails> {
  const { image, width, height } = await openPhoto(file, 1400);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(image, 0, 0, width, height);
  const { details } = await api.readPack(canvas.toDataURL("image/jpeg", 0.85));
  return details;
}
