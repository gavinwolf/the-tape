/**
 * CoinGecko provider — crypto majors, ETF flows, funding rates.
 *
 * CoinGecko Pro API is what we want; the free tier rate-limits
 * aggressively. Demo plan is $129/mo.
 *
 * For perp funding rates, we'd ideally use CoinGlass or Binance
 * directly; CoinGecko's derivative endpoints are limited. We
 * leave that as a stub for now.
 */

const BASE = "https://pro-api.coingecko.com/api/v3";

function headers(): HeadersInit {
  const k = process.env.COINGECKO_API_KEY;
  if (!k) throw new Error("COINGECKO_API_KEY not set");
  return { "x-cg-pro-api-key": k };
}

export interface CoinMarketData {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
  price_change_percentage_7d_in_currency?: number;
  price_change_percentage_30d_in_currency?: number;
  price_change_percentage_1y_in_currency?: number;
  market_cap: number;
  total_volume: number;
}

/**
 * Fetch market data for a list of coin IDs in one call.
 * Includes 24h, 7d, 30d, and 1y % changes.
 */
export async function getMarkets(ids: string[]): Promise<CoinMarketData[]> {
  const idsParam = ids.join(",");
  const url =
    `${BASE}/coins/markets?vs_currency=usd&ids=${idsParam}` +
    `&price_change_percentage=24h,7d,30d,1y&per_page=${ids.length}`;
  const res = await fetch(url, { headers: headers(), next: { revalidate: 0 } });
  if (!res.ok) {
    throw new Error(`CoinGecko markets: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) as CoinMarketData[];
}

/**
 * Approximate YTD by fetching the price on Jan 1 of the current year.
 * CoinGecko's history endpoint returns one day at a time.
 */
export async function priceOn(id: string, dateDDMMYYYY: string): Promise<number | null> {
  const url = `${BASE}/coins/${id}/history?date=${dateDDMMYYYY}&localization=false`;
  const res = await fetch(url, { headers: headers(), next: { revalidate: 0 } });
  if (!res.ok) return null;
  const json = (await res.json()) as { market_data?: { current_price?: { usd?: number } } };
  return json.market_data?.current_price?.usd ?? null;
}

/**
 * Stub: BTC/ETH ETF net flows. The right source is Farside, SoSoValue,
 * or CoinGlass — each has its own API. We leave this as an integration
 * point.
 */
export async function etfFlows(_asset: "btc" | "eth"): Promise<{ net5d_usd_m: number } | null> {
  // TODO: integrate Farside or SoSoValue
  return null;
}
