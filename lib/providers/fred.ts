/**
 * FRED provider — Treasury yields, credit spreads, real rates.
 *
 * FRED is free, generous rate limits, and the canonical source
 * for these series. The trade-off: it updates around 4pm ET, so
 * our 4:30am cron always has the prior day's data.
 *
 * API key: free at fred.stlouisfed.org/docs/api/api_key.html
 */

const BASE = "https://api.stlouisfed.org/fred";

function key(): string {
  const k = process.env.FRED_API_KEY;
  if (!k) throw new Error("FRED_API_KEY not set");
  return k;
}

interface FredObservation {
  date: string;
  value: string;  // FRED returns numbers as strings; "." for missing
}

interface FredResponse {
  observations: FredObservation[];
}

/**
 * Fetch the last N observations for a series. We fetch 270 days
 * to ensure we have YTD comparison points even after long weekends.
 */
export async function fetchSeries(seriesId: string, limit = 270): Promise<FredObservation[]> {
  const url = `${BASE}/series/observations?series_id=${seriesId}&api_key=${key()}&file_type=json&sort_order=desc&limit=${limit}`;
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) {
    throw new Error(`FRED ${seriesId}: ${res.status} ${await res.text()}`);
  }
  const json = (await res.json()) as FredResponse;
  return json.observations.filter((o) => o.value !== ".");
}

export function parseValue(obs: FredObservation): number {
  return parseFloat(obs.value);
}

/**
 * Helper: given observations sorted desc by date, return the
 * value for a specific date (or null if not present).
 */
export function valueOn(observations: FredObservation[], date: string): number | null {
  const match = observations.find((o) => o.date === date);
  return match ? parseValue(match) : null;
}

/**
 * Helper: given observations sorted desc, return the value from N
 * observations ago. Handles holidays/weekends naturally because
 * FRED skips them.
 */
export function valueNAgo(observations: FredObservation[], n: number): number | null {
  if (observations.length <= n) return null;
  return parseValue(observations[n]);
}
