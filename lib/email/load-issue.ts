import { createServiceClient } from "@/lib/db/client";
import type {
  Issue,
  Instrument,
  Price,
  Breadth,
  EarningsRow,
  EconRelease,
  UnusualOption,
  NewsStory,
} from "@/lib/db/types";

export interface IssueData {
  issue: Issue;
  prices: Map<string, Price>;
  instruments: Map<string, Instrument>;
  breadth: Breadth[];
  earnings: EarningsRow[];
  upcomingEarnings: EarningsRow[];
  econReleases: EconRelease[];
  unusualOptions: UnusualOption[];
  newsStories: NewsStory[];
}

/**
 * Single function that pulls everything needed to render an issue.
 * Called from both the render cron and the permalink page.
 */
export async function loadIssue(tradeDate: string): Promise<IssueData | null> {
  const db = createServiceClient();

  const { data: issue } = await db
    .from("issues")
    .select("*")
    .eq("trade_date", tradeDate)
    .single<Issue>();

  if (!issue) return null;

  const [pricesRes, instrumentsRes, breadthRes, earningsRes, econRes, optionsRes, newsRes] =
    await Promise.all([
      db.from("prices").select("*").eq("trade_date", tradeDate).returns<Price[]>(),
      db.from("instruments").select("*").eq("is_active", true).returns<Instrument[]>(),
      db.from("breadth").select("*").eq("trade_date", tradeDate).returns<Breadth[]>(),
      db
        .from("earnings")
        .select("*")
        .eq("trade_date", tradeDate)
        .eq("is_reported", true)
        .returns<EarningsRow[]>(),
      db
        .from("econ_releases")
        .select("*")
        .gte("release_date", tradeDate)
        .order("release_date", { ascending: true })
        .order("release_time", { ascending: true })
        .limit(10)
        .returns<EconRelease[]>(),
      db
        .from("unusual_options")
        .select("*")
        .eq("trade_date", tradeDate)
        .order("sort_rank", { ascending: true })
        .limit(8)
        .returns<UnusualOption[]>(),
      db
        .from("news_stories")
        .select("*")
        .eq("trade_date", tradeDate)
        .order("sort_rank", { ascending: true })
        .limit(5)
        .returns<NewsStory[]>(),
    ]);

  const { data: upcomingEarnings } = await db
    .from("earnings")
    .select("*")
    .gt("trade_date", tradeDate)
    .eq("is_reported", false)
    .order("trade_date", { ascending: true })
    .limit(8)
    .returns<EarningsRow[]>();

  const pricesMap = new Map<string, Price>();
  for (const p of pricesRes.data ?? []) pricesMap.set(p.symbol, p);

  const instrumentsMap = new Map<string, Instrument>();
  for (const i of instrumentsRes.data ?? []) instrumentsMap.set(i.symbol, i);

  return {
    issue,
    prices: pricesMap,
    instruments: instrumentsMap,
    breadth: breadthRes.data ?? [],
    earnings: earningsRes.data ?? [],
    upcomingEarnings: upcomingEarnings ?? [],
    econReleases: econRes.data ?? [],
    unusualOptions: optionsRes.data ?? [],
    newsStories: newsRes.data ?? [],
  };
}

/** Bound the universe by asset class — convenience for render. */
export function bySection(
  data: IssueData,
  assetClass: string,
  grouping?: string
): Array<{ instrument: Instrument; price: Price | undefined }> {
  const result: Array<{ instrument: Instrument; price: Price | undefined }> = [];
  for (const inst of data.instruments.values()) {
    if (inst.asset_class !== assetClass) continue;
    if (grouping && inst.grouping !== grouping) continue;
    result.push({ instrument: inst, price: data.prices.get(inst.symbol) });
  }
  result.sort((a, b) => a.instrument.sort_order - b.instrument.sort_order);
  return result;
}
