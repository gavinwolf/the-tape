import { createServiceClient } from "@/lib/db/client";
import { fetchSeries, parseValue, valueOn, valueNAgo } from "@/lib/providers/fred";
import type { Instrument } from "@/lib/db/types";

/**
 * Rates & credit ingest from FRED.
 *
 * For each series in the treasury/credit_spread universe we
 * compute level + 1D, 1W, and YTD changes in basis points.
 *
 * FRED reports yields as percentages (e.g. 4.31). We store
 * the level as-is and changes as bp (level diff × 100).
 */

function bpChange(now: number | null, then: number | null): number | null {
  if (now == null || then == null) return null;
  return Math.round((now - then) * 100);
}

export async function ingestRates(tradeDate: string) {
  const db = createServiceClient();

  const { data: instruments } = await db
    .from("instruments")
    .select("*")
    .in("asset_class", ["treasury", "credit_spread"])
    .eq("is_active", true)
    .returns<Instrument[]>();

  if (!instruments) throw new Error("No rate instruments");

  const yearStart = `${tradeDate.slice(0, 4)}-01-02`;

  for (const inst of instruments) {
    try {
      const obs = await fetchSeries(inst.symbol, 270);
      const latest = obs[0];
      if (!latest) continue;

      const level = parseValue(latest);
      const oneDayAgo = valueNAgo(obs, 1);
      const fiveDayAgo = valueNAgo(obs, 5);
      const ytd = valueOn(obs, yearStart) ?? parseValue(obs[obs.length - 1]);

      await db.from("prices").upsert({
        trade_date: tradeDate,
        symbol: inst.symbol,
        close: level,
        change_abs: oneDayAgo != null ? level - oneDayAgo : null,
        change_pct: bpChange(level, oneDayAgo),     // we repurpose as bp for rates
        change_pct_5d: bpChange(level, fiveDayAgo),
        change_pct_ytd: bpChange(level, ytd),
        volume: null,
        meta: { unit: "bp" },
      });
    } catch (err) {
      console.error(`[rates] ${inst.symbol}:`, err);
    }
  }

  console.log(`[rates] ${tradeDate}: ${instruments.length} series ingested`);
}
