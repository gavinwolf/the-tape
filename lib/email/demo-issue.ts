import type { IssueData } from "@/lib/email/load-issue";
import { defaultNewsStories } from "@/lib/email/default-news";
import type { Instrument, Price } from "@/lib/db/types";

const DEMO_DATE = "2026-05-15";

function inst(
  symbol: string,
  display_name: string,
  asset_class: Instrument["asset_class"],
  grouping: string,
  sort_order: number
): Instrument {
  return {
    symbol,
    display_name,
    asset_class,
    grouping,
    sort_order,
    is_active: true,
    meta: {},
  };
}

function px(
  symbol: string,
  close: number,
  change_pct: number,
  change_pct_5d = change_pct * 1.4,
  change_pct_ytd = change_pct * 3
): Price {
  return {
    trade_date: DEMO_DATE,
    symbol,
    close,
    change_abs: close * (change_pct / 100),
    change_pct,
    change_pct_5d,
    change_pct_ytd,
    volume: null,
    meta: {},
  };
}

/** Sample issue data for layout review without ingest / API keys. */
export function buildDemoIssue(tradeDate = DEMO_DATE): IssueData {
  const instruments = new Map<string, Instrument>([
    ["SPX", inst("SPX", "S&P 500", "equity_index", "us", 10)],
    ["IXIC", inst("IXIC", "Nasdaq Comp.", "equity_index", "us", 20)],
    ["NDX", inst("NDX", "Nasdaq 100", "equity_index", "us", 30)],
    ["DJI", inst("DJI", "Dow Jones", "equity_index", "us", 40)],
    ["RUT", inst("RUT", "Russell 2000", "equity_index", "us", 50)],
    ["MID", inst("MID", "S&P MidCap", "equity_index", "us", 60)],
    ["VIX", inst("VIX", "VIX", "equity_index", "us", 70)],
    ["XLC", inst("XLC", "Communication Svcs", "sector", "spx", 10)],
    ["XLK", inst("XLK", "Information Tech", "sector", "spx", 20)],
    ["XLY", inst("XLY", "Consumer Discr.", "sector", "spx", 30)],
    ["XLF", inst("XLF", "Financials", "sector", "spx", 40)],
    ["XLI", inst("XLI", "Industrials", "sector", "spx", 50)],
    ["XLB", inst("XLB", "Materials", "sector", "spx", 60)],
    ["XLV", inst("XLV", "Health Care", "sector", "spx", 70)],
    ["XLRE", inst("XLRE", "Real Estate", "sector", "spx", 80)],
    ["XLP", inst("XLP", "Cons. Staples", "sector", "spx", 90)],
    ["XLU", inst("XLU", "Utilities", "sector", "spx", 100)],
    ["XLE", inst("XLE", "Energy", "sector", "spx", 110)],
    ["DGS2", inst("DGS2", "2-yr Note", "treasury", "curve", 50)],
    ["DGS5", inst("DGS5", "5-yr Note", "treasury", "curve", 60)],
    ["DGS10", inst("DGS10", "10-yr Note", "treasury", "curve", 80)],
    ["DGS30", inst("DGS30", "30-yr Bond", "treasury", "curve", 100)],
    ["DXY", inst("DXY", "DXY", "fx", "major", 10)],
    ["EURUSD", inst("EURUSD", "EUR/USD", "fx", "major", 20)],
    ["USDJPY", inst("USDJPY", "USD/JPY", "fx", "major", 30)],
    ["GBPUSD", inst("GBPUSD", "GBP/USD", "fx", "major", 40)],
    ["USDCNY", inst("USDCNY", "USD/CNY", "fx", "em", 50)],
    ["CL", inst("CL", "Crude WTI", "commodity", "energy", 10)],
    ["GC", inst("GC", "Gold", "commodity", "metals", 40)],
    ["BTC", inst("BTC", "BTC", "crypto", "major", 10)],
    ["ETH", inst("ETH", "ETH", "crypto", "major", 20)],
  ]);

  const prices = new Map<string, Price>([
    ["SPX", px("SPX", 5892.14, 0.62)],
    ["IXIC", px("IXIC", 18421.63, 0.88)],
    ["NDX", px("NDX", 20112.45, 0.95)],
    ["DJI", px("DJI", 42112.45, 0.31)],
    ["RUT", px("RUT", 2088.12, 1.24)],
    ["MID", px("MID", 3124.88, 0.74)],
    ["VIX", px("VIX", 14.22, -4.1)],
    ["XLC", px("XLC", 78.42, 0.41)],
    ["XLK", px("XLK", 214.88, 1.12)],
    ["XLY", px("XLY", 198.44, 0.85)],
    ["XLF", px("XLF", 44.12, 0.22)],
    ["XLI", px("XLI", 128.66, 0.54)],
    ["XLB", px("XLB", 88.24, -0.18)],
    ["XLV", px("XLV", 142.88, 0.31)],
    ["XLRE", px("XLRE", 41.22, -0.42)],
    ["XLP", px("XLP", 78.44, 0.12)],
    ["XLU", px("XLU", 72.18, -0.28)],
    ["XLE", px("XLE", 88.12, -1.14)],
    ["DGS2", px("DGS2", 4.12, 0)],
    ["DGS5", px("DGS5", 4.08, 0)],
    ["DGS10", px("DGS10", 4.31, 0)],
    ["DGS30", px("DGS30", 4.52, 0)],
    ["DXY", px("DXY", 104.22, 0.18)],
    ["EURUSD", px("EURUSD", 1.0842, -0.12)],
    ["USDJPY", px("USDJPY", 156.42, 0.24)],
    ["GBPUSD", px("GBPUSD", 1.2642, -0.08)],
    ["USDCNY", px("USDCNY", 7.2412, 0.05)],
    ["CL", px("CL", 71.42, -1.82)],
    ["GC", px("GC", 2342.88, 0.44)],
    ["BTC", px("BTC", 68420, 2.14)],
    ["ETH", px("ETH", 3242, 1.88)],
  ]);

  return {
    issue: {
      trade_date: tradeDate,
      status: "sent",
      lead_kicker: "— The Close —",
      lead_headline: "Small Caps Lead as Yields Drift Lower Into the Weekend",
      lead_deck:
        "Breadth turns positive for a third session. Energy lags as crude slips below seventy-two.",
      html_free: null,
      html_paid: null,
      rendered_at: null,
      sent_at: null,
      free_recipients: 0,
      paid_recipients: 0,
      error: null,
      created_at: new Date().toISOString(),
    },
    prices,
    instruments,
    breadth: [],
    earnings: [
      {
        id: "1",
        trade_date: tradeDate,
        symbol: "DE",
        report_time: "AH",
        eps_actual: 2.84,
        eps_estimate: 2.71,
        revenue_actual: 12.4e9,
        revenue_estimate: 12.1e9,
        after_hours_pct: 1.2,
        is_reported: true,
      },
      {
        id: "2",
        trade_date: tradeDate,
        symbol: "AMAT",
        report_time: "AH",
        eps_actual: 2.12,
        eps_estimate: 2.05,
        revenue_actual: 6.7e9,
        revenue_estimate: 6.5e9,
        after_hours_pct: -0.8,
        is_reported: true,
      },
    ],
    upcomingEarnings: [],
    econReleases: [],
    unusualOptions: [
      {
        id: "1",
        trade_date: tradeDate,
        underlying: "NVDA",
        contract_type: "call",
        strike: 920,
        expiry: "2026-06-20",
        volume: 84200,
        open_interest: 12400,
        vol_oi_ratio: 6.8,
        premium_usd: 42e6,
        note: null,
        sort_rank: 1,
      },
    ],
    newsStories: defaultNewsStories(tradeDate),
  };
}
