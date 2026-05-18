import { createServiceClient } from "@/lib/db/client";
import { fetchSeries, parseValue, valueNAgo, valueOn } from "@/lib/providers/fred";
import type { Instrument } from "@/lib/db/types";

/**
 * Commodities ingest.
 *
 * FRED again, for free. Coverage is good for the bellwethers
 * but futures-style intraday is out of scope.
 *
 *   DCOILWTICO  → WTI Crude (spot, $/bbl)
 *   DCOILBRENTEU → Brent (spot, $/bbl)
 *   DHHNGSP     → Henry Hub Nat Gas ($/MMBtu)
 *   GOLDPMGBD228NLBM → Gold (London PM, $/oz)
 *   SLVPRUSD    → Silver (LBMA, $/oz)
 *   PCOPPUSDM   → Copper ($/lb)
 *
 * Grains are best from USDA / CME directly. We leave wheat/corn
 * as stubs until that integration lands.
 */

const COMM_FRED_MAP: Record<string, string> = {
  CL: "DCOILWTICO",
  BZ: "DCOILBRENTEU",
  NG: "DHHNGSP",
  GC: "GOLDPMGBD228NLBM",
  SI: "SLVPRUSD",
  HG: "PCOPPUSDM",
};

function pctChange(now: number | null, then: number | null): number | null {
  if (now == null || then == null || then === 0) return null;
  return ((now - then) / then) * 100;
}

export async function ingestCommodities(tradeDate: string) {
  const db = createServiceClient();

  const { data: instruments } = await db
    .from("instruments")
    .select("*")
    .eq("asset_class", "commodity")
    .eq("is_active", true)
    .returns<Instrument[]>();

  if (!instruments) throw new Error("No commodity instruments");

  const yearStart = `${tradeDate.slice(0, 4)}-01-02`;

  for (const inst of instruments) {
    const fredId = COMM_FRED_MAP[inst.symbol];
    if (!fredId) {
      // Grains, etc — handled by a different feed when integrated
      continue;
    }

    try {
      const obs = await fetchSeries(fredId, 270);
      const latest = obs[0];
      if (!latest) continue;

      const level = parseValue(latest);
      const oneDayAgo = valueNAgo(obs, 1);
      const ytd = valueOn(obs, yearStart) ?? parseValue(obs[obs.length - 1]);

      await db.from("prices").upsert({
        trade_date: tradeDate,
        symbol: inst.symbol,
        close: level,
        change_abs: oneDayAgo != null ? level - oneDayAgo : null,
        change_pct: pctChange(level, oneDayAgo),
        change_pct_5d: null,
        change_pct_ytd: pctChange(level, ytd),
        volume: null,
      });
    } catch (err) {
      console.error(`[commodities] ${inst.symbol}:`, err);
    }
  }

  console.log(`[commodities] ${tradeDate}: ${instruments.length} ingested`);
}
