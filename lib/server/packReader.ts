import "server-only";
import { findExpiryDate } from "@/lib/packText";
import { PackDetails, PRODUCT_CATEGORIES } from "@/types";
import { ApiError } from "./http";

const BASE_URL =
  process.env.ADAPTION_BASE_URL || "https://api.prod.adaptionlabs.ai/api/v1";
const MODEL = process.env.ADAPTION_MODEL || "gemma-4-31b-it";

export const packReaderEnabled = () => Boolean(process.env.ADAPTION_API_KEY);

const PROMPT = `This is a photo of a product pack, most likely sold in India.
Reply with one JSON object and nothing else, with these text fields:
"name": the product name a shopper would use, with the variant but without the weight, e.g. "Maggi 2-Minute Masala Noodles"
"brand": the brand, e.g. "Maggi"
"category": exactly one of ${PRODUCT_CATEGORIES.join(", ")}
"dateText": every manufacturing, packing, expiry or best before text on the pack, copied exactly as printed with its labels
Use "" for anything you cannot read in the photo. Do not guess.`;

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

function parseReply(reply: unknown): PackDetails {
  // Some models put the JSON inside a code block or add a sentence.
  const json = typeof reply === "string" ? reply.match(/\{[\s\S]*\}/)?.[0] : null;
  if (!json) throw new Error("The reply holds no JSON");
  const data = JSON.parse(json) as Record<string, unknown>;
  const category = text(data.category, 40);
  return {
    name: text(data.name, 120),
    brand: text(data.brand, 120),
    category: (PRODUCT_CATEGORIES as string[]).includes(category) ? category : "",
    // Worked out here, so day and month are never swapped by the model.
    expiryDate: findExpiryDate(text(data.dateText, 500)) ?? "",
  };
}

export async function readPack(image: string): Promise<PackDetails> {
  try {
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.ADAPTION_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0,
        max_completion_tokens: 2000,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: PROMPT },
              { type: "image_url", image_url: { url: image } },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(50_000),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    }
    const data = await res.json();
    return parseReply(data.choices?.[0]?.message?.content);
  } catch (err) {
    console.error("Pack photo reading failed", err);
    throw new ApiError(502, "The photo reader is not available right now.");
  }
}
