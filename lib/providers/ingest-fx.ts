import { createServiceClient } from "@/lib/db/client";
import { fetchSeries, parseValue, valueNAgo, valueOn } from "@/lib/providers/fred";
import type { Instrument } from "@/lib/db/types";

/**
 * FX ingest.
 *
 * For convenience and zero marginal cost, we use FRED's daily
 * H.10 series for the majors. This means our FX prints are the
 * NY Fed's noon rates from the prior day — fine for a digest,
 * not fine for trading. (If you want intraday, route this through
 * an FX-specific feed.)
 *
 * FRED series mapping:
 *   DEXUSEU  → EUR/USD (printed as USD per EUR, so we use directly)
 *   DEXJPUS  → USD/JPY
 *   DEXUSUK  → GBP/USD
 *   DEXCHUS  → USD/CNY
 *   DEXMXUS  → USD/MXN
 *   DEXSZUS  → USD/CHF
 *   DEXUSAL  → AUD/USD
 *   DTWEXBGS → Broad Dollar Index (use as DXY proxy)
 */

const FX_FRED_MAP: Record<string, string> = {
  EURUSD: "DEXUSEU",
  USDJPY: "DEXJPUS",
  GBPUSD: "DEXUSUK",
  USDCNY: "DEXCHUS",
  USDMXN: "DEXMXUS",
  USDCHF: "DEXSZUS",
  AUDUSD: "DEXUSAL",
  DXY:    "DTWEXBGS",
};

function pctChange(now: number | null, then: number | null): number | null {
  if (now == null || then == null || then === 0) return null;
  return ((now - then) / then) * 100;
}

export async function ingestFx(tradeDate: string) {
  const db = createServiceClient();

  const { data: instruments } = await db
    .from("instruments")
    .select("*")
    .eq("asset_class", "fx")
    .eq("is_active", true)
    .returns<Instrument[]>();

  if (!instruments) throw new Error("No FX instruments");

  const yearStart = `${tradeDate.slice(0, 4)}-01-02`;

  for (const inst of instruments) {
    const fredId = FX_FRED_MAP[inst.symbol];
    if (!fredId) continue;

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
      console.error(`[fx] ${inst.symbol}:`, err);
    }
  }

  console.log(`[fx] ${tradeDate}: ${instruments.length} pairs ingested`);
}
