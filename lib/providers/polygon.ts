/**
 * Polygon.io provider.
 *
 * We pull:
 *   - Daily close + prior close for indices (I:SPX, I:NDX, I:DJI, I:RUT, I:MID, I:VIX)
 *   - Daily close for sector ETFs (XLC, XLK, ...)
 *   - Grouped daily bars for the full equity universe (used for movers + breadth)
 *
 * Polygon's "grouped daily" endpoint returns every US ticker for
 * a given day in one call (~10MB JSON). That's the right primitive
 * for us — we filter client-side rather than paying per-ticker.
 *
 * Docs: https://polygon.io/docs/stocks
 */

const BASE = "https://api.polygon.io";

function key(): string {
  const k = process.env.POLYGON_API_KEY;
  if (!k) throw new Error("POLYGON_API_KEY not set");
  return k;
}

async function fetchJson<T>(path: string): Promise<T> {
  const url = `${BASE}${path}${path.includes("?") ? "&" : "?"}apiKey=${key()}`;
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) {
    throw new Error(`Polygon ${path}: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) as T;
}

export interface PolygonDailyBar {
  T: string;        // ticker
  o: number;        // open
  h: number;        // high
  l: number;        // low
  c: number;        // close
  v: number;        // volume
  vw?: number;      // vwap
  n?: number;       // transactions
  t: number;        // timestamp
}

/** Single ticker prior-close snapshot. Used for indices. */
export async function dailyClose(ticker: string, date: string): Promise<PolygonDailyBar | null> {
  type Resp = { results?: PolygonDailyBar };
  const r = await fetchJson<Resp>(`/v1/open-close/${ticker}/${date}?adjusted=true`);
  return r.results ?? null;
}

/**
 * Grouped daily bars for all US equities for one date.
 * Returns thousands of rows. We use this for movers + breadth.
 */
export async function groupedDaily(date: string): Promise<PolygonDailyBar[]> {
  type Resp = { results?: PolygonDailyBar[] };
  const r = await fetchJson<Resp>(`/v2/aggs/grouped/locale/us/market/stocks/${date}?adjusted=true`);
  return r.results ?? [];
}

/** Two-day window for a single ticker — used to compute %change. */
export async function twoDayBars(ticker: string, end: string): Promise<PolygonDailyBar[]> {
  // Polygon range endpoint returns inclusive bars
  type Resp = { results?: PolygonDailyBar[] };
  const start = new Date(end);
  start.setDate(start.getDate() - 7); // grab a week, take the last two valid
  const s = start.toISOString().split("T")[0];
  const r = await fetchJson<Resp>(
    `/v2/aggs/ticker/${ticker}/range/1/day/${s}/${end}?adjusted=true&sort=desc&limit=10`
  );
  return r.results ?? [];
}

/**
 * Unusual options activity proxy. Polygon's snapshot endpoint
 * gives us per-contract open interest and day volume for chains
 * with significant activity. We rank by vol/OI and notional.
 *
 * Note: requires Stocks Starter + Options Starter ($79+/mo combined
 * as of 2026; check current pricing).
 */
export async function optionsSnapshot(underlying: string) {
  type Contract = {
    details: { contract_type: "call" | "put"; strike_price: number; expiration_date: string };
    day?: { volume?: number; close?: number };
    open_interest?: number;
  };
  type Resp = { results?: Contract[] };
  const r = await fetchJson<Resp>(`/v3/snapshot/options/${underlying}?limit=250`);
  return r.results ?? [];
}
