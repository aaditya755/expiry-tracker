import type { ProductCategory } from "@/types";

/** One line of text found on a pack. */
export interface TextLine {
  text: string;
  /** How sure the reader is, from 0 to 1. */
  confidence: number;
  height: number;
  top: number;
}

export interface PackName {
  name: string;
  brand: string;
  category: ProductCategory | "";
  /** False when the brand or the product itself could not be made out. */
  sure: boolean;
}

/**
 * Common brands with the category they mostly sell in. Logos are the hardest
 * text on a pack, so a near match is corrected to the spelling here.
 */
const BRANDS: Record<string, ProductCategory | ""> = {
  Aashirvaad: "Grains & Pulses", Amul: "Dairy", Balaji: "Snacks", Barilla: "Grains & Pulses",
  Belvita: "Snacks", Bikaji: "Snacks", Bingo: "Snacks", Bisleri: "Beverages", Boost: "Beverages",
  Bournvita: "Beverages", Britannia: "Snacks", Bru: "Beverages", Cadbury: "Snacks",
  Catch: "Spices", Cheerios: "Grains & Pulses", "Coca-Cola": "Beverages", Colgate: "Personal Care",
  Complan: "Beverages", Crocin: "Medicines", Dabur: "", Daawat: "Grains & Pulses",
  Dettol: "Personal Care", Dove: "Personal Care", Everest: "Spices", Fanta: "Beverages",
  Ferrero: "Snacks", Fortune: "", Frooti: "Beverages", Haldirams: "Snacks", Heinz: "",
  Hersheys: "", Himalaya: "Personal Care", Horlicks: "Beverages", "India Gate": "Grains & Pulses",
  Kelloggs: "Grains & Pulses", Kinder: "Snacks", Kissan: "", KitKat: "Snacks", Kurkure: "Snacks",
  Kwality: "Frozen", Lays: "Snacks", Lifebuoy: "Personal Care", Limca: "Beverages",
  Lindt: "Snacks", Maaza: "Beverages", Maggi: "", Mars: "Snacks", McVities: "Snacks",
  MDH: "Spices", Milkmaid: "Dairy", Milma: "Dairy", "Monster Energy": "Beverages",
  "Mother Dairy": "Dairy", MTR: "", Nandini: "Dairy", Nescafe: "Beverages", Nestle: "",
  Nivea: "Personal Care", Nutella: "", Oreo: "Snacks", Parachute: "Personal Care",
  Parle: "Snacks", "Parle-G": "Snacks", Patanjali: "", Pepsi: "Beverages", Pepsodent: "Personal Care",
  Pringles: "Snacks", Quaker: "Grains & Pulses", "Real Fruit": "Beverages", "Red Bull": "Beverages",
  "Red Label": "Beverages", "Ritter Sport": "Snacks", Saffola: "", Sensodyne: "Personal Care",
  Snickers: "Snacks", Sprite: "Beverages", Sunfeast: "Snacks", Sunsilk: "Personal Care",
  "Taj Mahal": "Beverages", "Tata Salt": "Spices", "Tata Tea": "Beverages", "Thums Up": "Beverages",
  Twix: "Snacks", Vicks: "Medicines", Weetabix: "Grains & Pulses", Yippee: "Grains & Pulses",
};

/** Checked in order, because "milk chocolate" is a snack and not dairy. */
const CATEGORY_WORDS: [ProductCategory, RegExp][] = [
  ["Medicines", /tablet|capsule|syrup i\.?p|ointment|\bmg\b|paracetamol/i],
  ["Personal Care", /shampoo|soap|tooth ?paste|face ?wash|lotion|deodorant|conditioner/i],
  ["Frozen", /frozen|ice ?cream/i],
  ["Snacks", /biscuit|cookie|chips|crisps|namkeen|bhujia|\bsev\b|chocolat|wafer|cake|rusk|snack/i],
  ["Spices", /masala powder|turmeric|haldi|chilli powder|jeera|garam|spice/i],
  ["Grains & Pulses", /noodle|\batta\b|\brice\b|\bdal\b|flour|pasta|spaghetti|oats|cereal|muesli/i],
  ["Beverages", /juice|\btea\b|coffee|drink|\bcola\b|soda|water/i],
  ["Dairy", /milk|butter|cheese|paneer|curd|yogh?urt|ghee/i],
];

/** Text that is on many packs and is never the product's name. */
const NOT_A_NAME =
  /net|\bwt\b|weight|mrp|rs\.|₹|free|offer|\boff\b|\bnew\b|extra|pack|\best\b|since|scan|www|\.com|ingredient|consumer|serv|approx|kcal|^energy$|batch|exp|mfg|best before|image|illustration|quality|limited|recycl|%|\d+ ?(g|gm|kg|ml|l)\b/i;

const letters = (text: string) => text.toLowerCase().replace(/[^a-z]/g, "");

function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    row = next;
  }
  return row[b.length];
}

/** How many letters differ from the brand, or null if it is not a match. */
function brandDistance(text: string, brand: string): number | null {
  // A short name must be nearly exact, or "Batch" would turn into "Catch".
  const allowed = brand.length >= 8 ? 2 : brand.length >= 5 ? 1 : 0;
  if (brand.length < 8) {
    if (text[0] !== brand[0]) return null;
    // Only an end may be cut off, or "colate" would turn into "Colgate".
    if (text.length < brand.length && !brand.startsWith(text)) return null;
  }
  const distance = editDistance(text, brand);
  return distance <= allowed ? distance : null;
}

function findBrand(lines: TextLine[]) {
  // The biggest text goes first, since packs also name their maker in small.
  for (const line of lines) {
    const words = line.text.split(/[^A-Za-z']+/).map(letters).filter(Boolean);
    const pairs = words.slice(1).map((word, i) => words[i] + word);
    const texts = [letters(line.text), ...words, ...pairs];
    let best: { brand: string; distance: number; line: TextLine } | null = null;
    for (const brand of Object.keys(BRANDS)) {
      for (const text of texts) {
        const distance = brandDistance(text, letters(brand));
        if (distance !== null && distance < (best?.distance ?? Infinity)) {
          best = { brand, distance, line };
        }
      }
    }
    if (best) return best;
  }
  return null;
}

const titleCase = (text: string) =>
  text.toLowerCase().replace(/(^|[\s\-&(])([a-zà-ÿ])/g, (_, gap, letter) => gap + letter.toUpperCase());

/** Works out what the product is from the text on the front of its pack. */
export function describePack(found: TextLine[], knownBrand = ""): PackName {
  const lines = [...found].sort((a, b) => b.height - a.height);
  const match = findBrand(lines);
  const brand = match?.brand ?? knownBrand;

  const readable = lines.filter(
    (line) =>
      line !== match?.line &&
      line.confidence >= 0.9 &&
      letters(line.text).length >= 4 &&
      letters(line.text).length >= line.text.length * 0.7 &&
      !NOT_A_NAME.test(line.text) &&
      // Longer lines are slogans, sometimes read without their spaces.
      line.text.trim().split(/\s+/).length < 5 &&
      !/[a-z]{15}/i.test(line.text) &&
      // The brand again, perhaps misread.
      !(brand && editDistance(letters(line.text), letters(brand)) <= 2)
  );
  // The variant is printed smaller than the brand, but not tiny. Without a
  // known brand, only the biggest text on the pack is likely to be the name.
  const smallest = match
    ? Math.max(match.line.height * 0.25, (readable[0]?.height ?? 0) * 0.6)
    : (lines[0]?.height ?? 0) * 0.8;
  const words = readable
    .filter((line) => line.height >= smallest)
    .slice(0, match ? 2 : 1)
    .sort((a, b) => a.top - b.top)
    .map((line) => titleCase(line.text.replace(/[^\p{L}\d)]+$/u, "").trim()));

  const all = found.map((line) => line.text).join(" ");
  const category =
    CATEGORY_WORDS.find(([, pattern]) => pattern.test(all))?.[0] ??
    (match ? BRANDS[match.brand] : "");

  return {
    name: [brand, ...new Set(words)].filter(Boolean).join(" "),
    brand,
    category,
    sure: Boolean(brand && words.length),
  };
}
