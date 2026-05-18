import { createServiceClient } from "@/lib/db/client";
import { getMarkets, priceOn } from "@/lib/providers/coingecko";
import type { Instrument } from "@/lib/db/types";

/**
 * Crypto ingest from CoinGecko.
 *
 * CoinGecko gives us 24h/7d/30d/1y change percentages out of the
 * box. For YTD we need a separate history call per asset.
 */

function ddmmyyyy(date: string): string {
  // CoinGecko's /history endpoint wants dd-mm-yyyy
  const [y, m, d] = date.split("-");
  return `${d}-${m}-${y}`;
}

export async function ingestCrypto(tradeDate: string) {
  const db = createServiceClient();

  const { data: instruments } = await db
    .from("instruments")
    .select("*")
    .eq("asset_class", "crypto")
    .eq("is_active", true)
    .returns<Instrument[]>();

  if (!instruments) throw new Error("No crypto instruments");

  const ids = instruments
    .map((i) => (i.meta as { cg_id?: string }).cg_id)
    .filter((x): x is string => Boolean(x));

  const markets = await getMarkets(ids);
  const yearStart = `${tradeDate.slice(0, 4)}-01-01`;
  const yearStartDDMM = ddmmyyyy(yearStart);

  for (const inst of instruments) {
    const cgId = (inst.meta as { cg_id?: string }).cg_id;
    if (!cgId) continue;
    const market = markets.find((m) => m.id === cgId);
    if (!market) continue;

    // Fetch YTD baseline (one extra call per coin per day)
    let ytdPct: number | null = null;
    try {
      const ytdPrice = await priceOn(cgId, yearStartDDMM);
      if (ytdPrice) {
        ytdPct = ((market.current_price - ytdPrice) / ytdPrice) * 100;
      }
    } catch {
      // non-fatal
    }

    await db.from("prices").upsert({
      trade_date: tradeDate,
      symbol: inst.symbol,
      close: market.current_price,
      change_abs: null,
      change_pct: market.price_change_percentage_24h,
      change_pct_5d: market.price_change_percentage_7d_in_currency ?? null,
      change_pct_ytd: ytdPct,
      volume: market.total_volume,
      meta: { market_cap: market.market_cap },
    });
  }

  console.log(`[crypto] ${tradeDate}: ${instruments.length} assets ingested`);
}
