/**
 * Hand-written type shims so the app compiles before the
 * Supabase project exists. Regenerate with:
 *   npm run db:types
 * once you've run the migration against a real project.
 */

export type AssetClass =
  | "equity_index"
  | "equity"
  | "sector"
  | "treasury"
  | "credit_spread"
  | "fed_funds"
  | "fx"
  | "commodity"
  | "crypto";

export type IssueStatus = "pending" | "rendering" | "ready" | "sent" | "failed";
export type SubscriptionStatus = "active" | "paused" | "unsubscribed";
export type PlanTier = "free" | "paid";

export interface Issue {
  trade_date: string;
  status: IssueStatus;
  lead_kicker: string | null;
  lead_headline: string | null;
  lead_deck: string | null;
  html_free: string | null;
  html_paid: string | null;
  rendered_at: string | null;
  sent_at: string | null;
  free_recipients: number;
  paid_recipients: number;
  error: string | null;
  created_at: string;
}

export interface Instrument {
  symbol: string;
  display_name: string;
  asset_class: AssetClass;
  grouping: string | null;
  sort_order: number;
  is_active: boolean;
  meta: Record<string, unknown>;
}

export interface Price {
  trade_date: string;
  symbol: string;
  close: number;
  change_abs: number | null;
  change_pct: number | null;
  change_pct_5d: number | null;
  change_pct_ytd: number | null;
  volume: number | null;
  meta: Record<string, unknown>;
}

export interface Breadth {
  trade_date: string;
  exchange: string;
  advancers: number | null;
  decliners: number | null;
  new_highs: number | null;
  new_lows: number | null;
  volume_shares: number | null;
}

export interface EarningsRow {
  id: string;
  trade_date: string;
  symbol: string;
  report_time: string | null;
  eps_actual: number | null;
  eps_estimate: number | null;
  revenue_actual: number | null;
  revenue_estimate: number | null;
  after_hours_pct: number | null;
  is_reported: boolean;
}

export interface EconRelease {
  id: string;
  release_date: string;
  release_time: string | null;
  event: string;
  consensus: string | null;
  prior: string | null;
  actual: string | null;
  importance: number;
  country: string;
}

export interface NewsStory {
  id: string;
  trade_date: string;
  sort_rank: number;
  headline: string;
  brief: string;
  source: string | null;
}

export interface UnusualOption {
  id: string;
  trade_date: string;
  underlying: string;
  contract_type: "call" | "put";
  strike: number;
  expiry: string;
  volume: number;
  open_interest: number;
  vol_oi_ratio: number;
  premium_usd: number | null;
  note: string | null;
  sort_rank: number;
}

export interface Subscriber {
  id: string;
  email: string;
  status: SubscriptionStatus;
  plan: PlanTier;
  confirmed_at: string | null;
  confirmation_token: string | null;
  unsubscribe_token: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  current_period_end: string | null;
  watchlist: string[];
  timezone: string;
  sent_count: number;
  last_sent_at: string | null;
  created_at: string;
}
