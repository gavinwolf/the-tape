-- ─────────────────────────────────────────────────────────────
-- The Tape · initial schema
-- One row per (date, instrument) for prices, normalized.
-- One row per (date) for issue metadata.
-- Subscribers table is independent of auth.users so we can
-- accept email-only signups without forcing account creation.
-- ─────────────────────────────────────────────────────────────

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ── ENUMS ────────────────────────────────────────────────────
create type asset_class as enum (
  'equity_index', 'equity', 'sector',
  'treasury', 'credit_spread', 'fed_funds',
  'fx', 'commodity',
  'crypto'
);

create type plan_tier as enum ('free', 'paid');
create type issue_status as enum ('pending', 'rendering', 'ready', 'sent', 'failed');
create type subscription_status as enum ('active', 'paused', 'unsubscribed');

-- ── ISSUES ───────────────────────────────────────────────────
-- One per trading day. Stores the rendered HTML so the
-- permalink at /issue/[date] is a single SELECT.
create table issues (
  trade_date     date primary key,
  status         issue_status not null default 'pending',
  lead_kicker    text,
  lead_headline  text,
  lead_deck      text,
  html_free      text,
  html_paid      text,
  rendered_at    timestamptz,
  sent_at        timestamptz,
  free_recipients integer default 0,
  paid_recipients integer default 0,
  error          text,
  created_at     timestamptz not null default now()
);

create index issues_status_idx on issues(status);
create index issues_sent_at_idx on issues(sent_at desc);

-- ── INSTRUMENTS ──────────────────────────────────────────────
-- Symbol master. Display name, asset class, sort order
-- within its grouping.
create table instruments (
  symbol         text primary key,
  display_name   text not null,
  asset_class    asset_class not null,
  grouping       text,
  sort_order     integer not null default 0,
  is_active      boolean not null default true,
  meta           jsonb default '{}'::jsonb,
  created_at     timestamptz not null default now()
);

create index instruments_class_idx on instruments(asset_class, sort_order);

-- ── PRICES ───────────────────────────────────────────────────
-- One row per (trade_date, symbol). Stores the close and
-- pre-computed deltas. We do the math at ingest, not at render.
create table prices (
  trade_date     date not null,
  symbol         text not null references instruments(symbol),
  close          numeric(18, 6) not null,
  change_abs     numeric(18, 6),
  change_pct     numeric(10, 4),
  change_pct_5d  numeric(10, 4),
  change_pct_ytd numeric(10, 4),
  volume         numeric(20, 2),
  meta           jsonb default '{}'::jsonb,
  primary key (trade_date, symbol)
);

create index prices_date_idx on prices(trade_date desc);
create index prices_symbol_idx on prices(symbol, trade_date desc);

-- ── BREADTH ──────────────────────────────────────────────────
create table breadth (
  trade_date     date not null,
  exchange       text not null,    -- 'NYSE' | 'NASDAQ'
  advancers      integer,
  decliners      integer,
  new_highs      integer,
  new_lows       integer,
  volume_shares  numeric(20, 2),
  primary key (trade_date, exchange)
);

-- ── EARNINGS ─────────────────────────────────────────────────
create table earnings (
  id             uuid primary key default uuid_generate_v4(),
  trade_date     date not null,
  symbol         text not null,
  report_time    text,             -- 'BMO' | 'AMC' | 'DMH'
  eps_actual     numeric(10, 4),
  eps_estimate   numeric(10, 4),
  revenue_actual numeric(18, 2),
  revenue_estimate numeric(18, 2),
  after_hours_pct numeric(10, 4),
  is_reported    boolean not null default false,
  created_at     timestamptz not null default now()
);

create index earnings_date_idx on earnings(trade_date desc);
create index earnings_symbol_idx on earnings(symbol);

-- ── ECONOMIC CALENDAR ────────────────────────────────────────
create table econ_releases (
  id             uuid primary key default uuid_generate_v4(),
  release_date   date not null,
  release_time   text,             -- 'HH:MM ET' as a string for display
  event          text not null,
  consensus      text,
  prior          text,
  actual         text,
  importance     smallint not null default 1, -- 1..3
  country        text not null default 'US',
  created_at     timestamptz not null default now()
);

create index econ_date_idx on econ_releases(release_date, release_time);

-- ── UNUSUAL OPTIONS ──────────────────────────────────────────
create table unusual_options (
  id             uuid primary key default uuid_generate_v4(),
  trade_date     date not null,
  underlying     text not null,
  contract_type  text not null,    -- 'call' | 'put'
  strike         numeric(12, 2) not null,
  expiry         date not null,
  volume         bigint not null,
  open_interest  bigint not null,
  vol_oi_ratio   numeric(10, 4) not null,
  premium_usd    numeric(18, 2),
  note           text,
  sort_rank      integer not null default 0
);

create index unusual_date_idx on unusual_options(trade_date, sort_rank);

-- ── SUBSCRIBERS ──────────────────────────────────────────────
-- Decoupled from auth.users; double opt-in via confirmation_token.
create table subscribers (
  id                    uuid primary key default uuid_generate_v4(),
  email                 citext not null unique,
  status                subscription_status not null default 'active',
  plan                  plan_tier not null default 'free',
  confirmed_at          timestamptz,
  confirmation_token    text,
  unsubscribe_token     text not null default encode(gen_random_bytes(24), 'hex'),
  stripe_customer_id    text,
  stripe_subscription_id text,
  current_period_end    timestamptz,
  watchlist             text[] default '{}',
  timezone              text default 'America/New_York',
  sent_count            integer not null default 0,
  last_sent_at          timestamptz,
  created_at            timestamptz not null default now()
);

create extension if not exists citext;

create index subscribers_status_idx on subscribers(status, plan);
create index subscribers_confirmation_idx on subscribers(confirmation_token);

-- ── SEND LOG ─────────────────────────────────────────────────
-- One row per (issue, subscriber) for delivery tracking.
create table send_log (
  id             uuid primary key default uuid_generate_v4(),
  trade_date     date not null references issues(trade_date),
  subscriber_id  uuid not null references subscribers(id) on delete cascade,
  resend_id      text,
  status         text not null,    -- 'sent' | 'bounced' | 'complained' | 'failed'
  opened_at      timestamptz,
  clicked_at     timestamptz,
  error          text,
  sent_at        timestamptz not null default now()
);

create index send_log_date_idx on send_log(trade_date);
create index send_log_subscriber_idx on send_log(subscriber_id);

-- ── RLS ──────────────────────────────────────────────────────
-- Issues are public-readable. Everything else is service-role only.
alter table issues enable row level security;
alter table instruments enable row level security;
alter table prices enable row level security;
alter table breadth enable row level security;
alter table earnings enable row level security;
alter table econ_releases enable row level security;
alter table unusual_options enable row level security;
alter table subscribers enable row level security;
alter table send_log enable row level security;

create policy "issues are public when sent"
  on issues for select
  using (status in ('sent', 'ready'));

create policy "instruments public read"
  on instruments for select using (true);

create policy "prices public read"
  on prices for select using (true);

-- (subscribers/send_log have no public policies; service role bypasses RLS)

-- ── HELPER: latest trade_date ────────────────────────────────
create or replace function latest_trade_date()
returns date language sql stable as $$
  select max(trade_date) from issues where status = 'sent'
$$;
