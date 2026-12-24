/**
 * Finds the expiry date in text printed on a pack, such as "EXP 12/05/27",
 * "USE BY MAY 2027" or "PKD 03/26 BEST BEFORE 9 MONTHS FROM PACKAGING".
 * Numeric dates are read day first, as they are printed in India.
 */

const MONTHS = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
const MONTH_NAME = "(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*";
const GAP = "[\\s./\\-,':]*";
const SEPARATOR = "\\s?[./\\-]\\s?";

const EXPIRY = /EXP|USE\s*(BY|BEFORE)|BEST\s*BEFORE|\bBB[DE]?\b|\bB\.?B\.?F?\b/g;
const MADE = /MFG|MFD|MANUF|PKD|PACKED|PACKAG|PACKING|\bMF\b|\bPR?[D0]\b|\bDOM\b|\bPROD/g;

interface FoundDate {
  iso: string;
  index: number;
}

/** Fixes letters and digits that text readers mix up, e.g. "O5/2O27", "0CT". */
function fixDigits(text: string): string {
  return text.replace(/[0-9OQDILSBZ|]*\d[0-9OQDILSBZ|]*/g, (word) =>
    // A word with more letters than digits is a word, such as "B12".
    word.replace(/\D/g, "").length * 2 < word.length
      ? word
      : word
          .replace(/[OQD]/g, "0")
          .replace(/[IL|]/g, "1")
          .replace(/S/g, "5")
          .replace(/B/g, "8")
          .replace(/Z/g, "2")
  ).replace(/0CT/g, "OCT").replace(/N0V/g, "NOV");
}

function toIso(day: number | null, month: number, yearText: string): string | null {
  const year = yearText.length === 2 ? 2000 + Number(yearText) : Number(yearText);
  if (year < 2015 || year > 2045 || month < 1 || month > 12) return null;
  const daysInMonth = new Date(year, month, 0).getDate();
  // "05/2027" means the product is good until the end of that month.
  const date = day ?? daysInMonth;
  if (date < 1 || date > daysInMonth) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
}

function findDates(text: string): FoundDate[] {
  const found: FoundDate[] = [];
  let rest = text;

  // Longer forms go first. What matched is blanked so it is not read twice.
  const take = (pattern: string, read: (m: string[]) => string | null) => {
    rest = rest.replace(new RegExp(pattern, "g"), (...args) => {
      const match = args[0] as string;
      const index = args.find((arg) => typeof arg === "number") as number;
      const iso = read(args as string[]);
      if (!iso) return match;
      found.push({ iso, index });
      return " ".repeat(match.length);
    });
  };
  const month = (name: string) => MONTHS.indexOf(name) + 1;

  take(`(?<!\\d)(20\\d\\d)${SEPARATOR}(\\d{1,2})${SEPARATOR}(\\d{1,2})(?!\\d)`, (m) =>
    toIso(Number(m[3]), Number(m[2]), m[1])
  );
  take(`(?<!\\d)(\\d{1,2})${SEPARATOR}(\\d{1,2})${SEPARATOR}(20\\d\\d|\\d\\d)(?!\\d)`, (m) =>
    toIso(Number(m[1]), Number(m[2]), m[3])
  );
  // Dot-printed slashes can look like colons. A label rules out a time.
  take("(?<=(?:EXP|BY|BEFORE|MFG|MFD|PKD)\\W{0,4})(\\d\\d):(\\d\\d):(20\\d\\d|\\d\\d)(?!\\d)", (m) =>
    toIso(Number(m[1]), Number(m[2]), m[3])
  );
  // A slash is easily read as a 1 or missed, as in "21/12127" and "28/122026".
  take("(?<!\\d)(\\d\\d)/1?(\\d\\d)1?(20\\d\\d)(?!\\d)", (m) =>
    toIso(Number(m[1]), Number(m[2]), m[3])
  );
  take("(?<!\\d)(\\d\\d)1?(\\d\\d)/(20\\d\\d)(?!\\d)", (m) =>
    toIso(Number(m[1]), Number(m[2]), m[3])
  );
  take("(?<!\\d)(\\d\\d)/(\\d\\d)1(\\d\\d)(?!\\d)", (m) =>
    toIso(Number(m[1]), Number(m[2]), m[3])
  );
  // A dot-printed slash can also look like a 7, as in "EXP 06706727". Other
  // long numbers can have this form too, so the pack must mention a date.
  if (text.search(EXPIRY) >= 0 || text.search(MADE) >= 0) {
    take("(?<!\\d)(\\d\\d)[7/](\\d\\d)[7/](20\\d\\d|\\d\\d)(?!\\d)", (m) =>
      toIso(Number(m[1]), Number(m[2]), m[3])
    );
  }
  take(`(?<!\\d)(\\d{1,2})${GAP}${MONTH_NAME}${GAP}(20\\d\\d|\\d\\d)(?!\\d)`, (m) =>
    toIso(Number(m[1]), month(m[2]), m[3])
  );
  take(`(?<![A-Z])${MONTH_NAME}${GAP}(20\\d\\d|\\d\\d)(?!\\d)`, (m) =>
    toIso(null, month(m[1]), m[2])
  );
  // After a slash it is the rest of a full date whose day was misread, and
  // after a letter it is a misread month name, such as "M2.2027" for May.
  take(`(?<=^|[^A-Z\\d/]|EXP|BY|BEFORE|MFG|MFD|PKD)(\\d{1,2})${SEPARATOR}(20\\d\\d|\\d\\d)(?!\\d)`, (m) =>
    toIso(null, Number(m[1]), m[2])
  );
  return found.sort((a, b) => a.index - b.index);
}

/** The kind of label that comes closest before a date. */
function labelBefore(text: string, index: number): "expiry" | "made" | null {
  const last = (pattern: RegExp) =>
    Math.max(-1, ...[...text.slice(0, index).matchAll(pattern)].map((m) => m.index));
  const expiry = last(EXPIRY);
  const made = last(MADE);
  if (expiry < 0 && made < 0) return null;
  return expiry > made ? "expiry" : "made";
}

function addPeriod(iso: string, count: number, unit: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  if (unit.startsWith("D")) {
    return toIsoDate(new Date(year, month - 1, day + count));
  }
  const months = unit.startsWith("Y") ? count * 12 : count;
  const lastDay = new Date(year, month + months, 0).getDate();
  return toIsoDate(new Date(year, month - 1 + months, Math.min(day, lastDay)));
}

function toIsoDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function findExpiryDate(input: string): string | null {
  const text = fixDigits(input.toUpperCase());
  const dates = findDates(text);
  if (!dates.length) return null;

  const labelled = dates.map((date) => ({
    ...date,
    label: labelBefore(text, date.index),
  }));
  const isos = dates.map((date) => date.iso).sort();
  const latest = isos[isos.length - 1];

  // "Best before 9 months from packaging" needs the packing date. Only the
  // start of "months" is checked, because the rest is often misread.
  const period = text.match(/(?<!\d)(\d{1,3})\s*(M[O0]|DAY|YEAR)/);
  if (period && isos[0] === latest) {
    const made = labelled.find((date) => date.label === "made") ?? labelled[0];
    return addPeriod(made.iso, Number(period[1]), period[2]);
  }

  // The number of months could not be read, so the expiry is not known.
  if (/PACKAG|FROM/.test(text) && isos[0] === latest) return null;

  // Labels are often printed in one column and dates in another, so with two
  // different dates the later one is the expiry whatever label is nearest.
  if (isos[0] !== latest) return latest;

  // One date that is clearly the making date is not an expiry date.
  return labelled.every((date) => date.label === "made") ? null : latest;
}

/** Whether the text has a date or a label that comes with one. */
export function mentionsDate(input: string): boolean {
  const text = fixDigits(input.toUpperCase());
  return (
    findDates(text).length > 0 ||
    text.search(EXPIRY) >= 0 ||
    text.search(MADE) >= 0
  );
}
