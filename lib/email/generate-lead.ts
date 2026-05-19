import { createServiceClient } from "@/lib/db/client";
import type { Price, Instrument } from "@/lib/db/types";

/**
 * Lead headline generator.
 *
 * The only LLM-generated content in the issue. Reads the day's
 * top-line metrics and produces:
 *   - kicker:   "— The Close —" or similar
 *   - headline: ≤14 words, newspaper voice
 *   - deck:     one italicized subhead, ≤20 words
 *
 * Uses Claude Haiku — fast, cheap, voice-stable.
 * Cost per issue: ~$0.001.
 */

const SYSTEM_PROMPT = `You are the headline writer for The Tape, a daily markets digest styled after the WSJ tearsheet circa 1995.

Voice:
- Plain, declarative, present tense
- Numbers in numerals, not words
- No adjectives like "stunning" or "shocking"
- No "amid", "as", "while" — just say what happened
- No emojis, no exclamation points

Always return strict JSON with three keys: kicker, headline, deck.

The kicker is a short label like "— The Close —", "— After the Bell —", "— Friday's Tape —".
The headline is the day's lede. Max 14 words. Title case is fine but not required.
The deck is one italicized subhead expanding the headline. Max 20 words.

Example output:
{"kicker":"— The Close —","headline":"Small Caps Lead, Yields Drift Lower as Soft CPI Echoes Through the Week","deck":"Breadth turns positive for the third straight session. Energy lags as crude slips below seventy."}`;

interface AnthropicMessage {
  content: Array<{ type: string; text?: string }>;
}

async function callAnthropic(prompt: string): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY not set");

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 400,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    throw new Error(`Anthropic API: ${res.status} ${await res.text()}`);
  }

  const json = (await res.json()) as AnthropicMessage;
  const text = json.content.find((c) => c.type === "text")?.text;
  if (!text) throw new Error("No text in Anthropic response");
  return text;
}

export async function generateLead(tradeDate: string): Promise<{
  kicker: string;
  headline: string;
  deck: string;
}> {
  const db = createServiceClient();

  // Pull the day's key levels
  const { data: prices } = await db
    .from("prices")
    .select("*, instruments(display_name, asset_class)")
    .eq("trade_date", tradeDate)
    .in("symbol", ["SPX", "IXIC", "DJI", "RUT", "VIX", "DGS10", "DGS2", "DXY", "CL", "GC", "BTC"])
    .returns<(Price & { instruments: Pick<Instrument, "display_name" | "asset_class"> })[]>();

  if (!prices || prices.length === 0) {
    throw new Error(`No prices for ${tradeDate}`);
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return fallbackLead(tradeDate, prices);
  }

  const lines = prices.map((p) => {
    const name = p.instruments.display_name;
    const chg = p.change_pct != null ? p.change_pct.toFixed(2) : "n/a";
    const unit = p.instruments.asset_class === "treasury" ? "bp" : "%";
    return `${name}: ${p.close.toFixed(2)} (${chg}${unit})`;
  });

  const prompt = `Today is ${tradeDate}. Here are the closing levels and changes for the major benchmarks:

${lines.join("\n")}

Write the lead for today's edition. Return only the JSON object, no preamble.`;

  const raw = await callAnthropic(prompt);

  // Strip code fences if model wrapped output
  const cleaned = raw.replace(/```json\s*|\s*```/g, "").trim();
  const parsed = JSON.parse(cleaned) as { kicker: string; headline: string; deck: string };

  return parsed;
}

function fallbackLead(
  tradeDate: string,
  prices: (Price & { instruments: Pick<Instrument, "display_name" | "asset_class"> })[]
): { kicker: string; headline: string; deck: string } {
  const spx = prices.find((p) => p.symbol === "SPX");
  const chg = spx?.change_pct;
  const dir =
    chg == null ? "Mixed Session" : chg >= 0 ? "Stocks Advance" : "Stocks Retreat";
  return {
    kicker: "— The Close —",
    headline: `${dir} Into the Close of ${tradeDate}`,
    deck: "Lead headline placeholder — set ANTHROPIC_API_KEY for generated copy.",
  };
}
