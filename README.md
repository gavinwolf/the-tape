# The Tape

> A daily ledger of the world's prices &amp; what moved them.

Newspaper-style markets digest delivered every weekday at 5:00am Eastern. Equities, rates, FX, commodities, crypto, earnings, and unusual options — set in real typography, with no chatter.

Inspired by [boxscore.email](https://boxscore.email)'s treatment of baseball — but for markets.

```
─────────────────────────────────────────
                THE TAPE
   A daily ledger of the world's prices
─────────────────────────────────────────
   No. 037  ·  For the close of May 15
─────────────────────────────────────────
```

## Stack

- **Next.js 14** (App Router, RSC)
- **Supabase** Postgres + Row-level security
- **Resend** for email delivery + batching
- **Stripe** for paid tier ($10/mo, $99/yr)
- **React Email** templates (same component renders to email HTML *and* the web permalink)
- **Vercel Cron** for ingest → render → send pipeline
- **Anthropic Claude Haiku** for the daily lead headline (~$0.001/issue)

### Data providers

| Asset class | Provider | Plan |
|---|---|---|
| US equities, indices, sectors | [Polygon.io](https://polygon.io) | Stocks Starter |
| Treasury curve, credit spreads, real rates | [FRED](https://fred.stlouisfed.org) | Free |
| FX majors / EM | FRED (H.10) | Free |
| Commodities | FRED | Free |
| Crypto | [CoinGecko Pro](https://www.coingecko.com/en/api/pricing) | Demo |
| Unusual options | Polygon Options Starter | $79/mo add-on |
| Earnings / econ calendar | Polygon + manual seed | — |

## Architecture

```
                   ┌─────────────────────────────┐
4:30am ET cron  →  │  /api/cron/ingest           │  ──► Polygon, FRED, CoinGecko
                   │  (fan-out, in parallel)     │  ──► Postgres (prices, breadth)
                   └─────────────────────────────┘

                   ┌─────────────────────────────┐
4:45am ET cron  →  │  /api/cron/render           │  ──► Claude Haiku (1 call → lead headline)
                   │  generate lead + render     │  ──► Postgres (html_free, html_paid)
                   └─────────────────────────────┘

                   ┌─────────────────────────────┐
5:00am ET cron  →  │  /api/cron/send             │  ──► Resend batch send
                   │  fetch confirmed subs       │  ──► Postgres (send_log)
                   │  send free/paid HTML        │
                   └─────────────────────────────┘
```

The `TapeIssue` React component renders identically to:
- The HTML email
- The public permalink at `/issue/2026-05-15`

Same data, same component, two surfaces.

## Local development

```bash
# 1. Clone & install
git clone https://github.com/YOUR/the-tape.git
cd the-tape
npm install

# 2. Configure environment
cp .env.example .env.local
# Fill in keys: Supabase, Polygon, FRED, CoinGecko, Resend, Stripe, Anthropic

# 3. Set up Supabase
npx supabase link --project-ref $SUPABASE_PROJECT_REF
npx supabase db push                      # runs migrations
npm run db:types                          # regenerates lib/db/types.ts

# 4. Run an ingest locally
npm run ingest:all                        # most recent trading day
npm run ingest:all -- 2026-05-14          # specific date

# 5. Render an issue to disk
npm run render:today
open .tmp/issue-*-paid.html

# 6. Run the dev server
npm run dev
```

## Production setup

### Vercel

1. `vercel link`
2. Push secrets: `vercel env add` for each variable in `.env.example`
3. `vercel --prod`
4. Crons in `vercel.json` activate automatically (requires Pro plan or higher for cron)

### Supabase

The migrations in `supabase/migrations/` are the canonical schema. Apply with:

```bash
npx supabase db push
```

### Resend

- Create an audience (optional — we manage subscribers in Postgres)
- Verify your sending domain (SPF, DKIM, DMARC)
- Set `EMAIL_FROM` to a verified sender
- Enable click/open tracking in the Resend dashboard

### Stripe

- Create two prices: monthly ($10) and annual ($99)
- Add webhook endpoint pointing to `/api/stripe/webhook`
- Subscribe to: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`

## What's in an issue

### Free tier
- Index strip (SPX, IXIC, DJI, RUT, 10Y, VIX)
- Lead headline + deck
- US equity indices: close, change, %, YTD
- S&amp;P sector performance: day / week / YTD
- Breadth: advancers, decliners, new highs/lows
- Full Treasury curve: 1mo → 30yr, 1D/1W/YTD in bp
- Credit spreads: IG OAS, HY OAS, breakevens, real rates
- FX majors + EM
- Commodities: energy, metals, grains
- Crypto majors with YTD

### Paid tier (everything above, plus)
- After-the-bell earnings: EPS A vs E, revenue, AH price action
- Week-ahead earnings calendar
- Week-ahead economic calendar with consensus &amp; importance dots
- Unusual options activity: top 8 by Vol/OI with notional premium

## Project structure

```
the-tape/
├── app/
│   ├── api/
│   │   ├── cron/{ingest,render,send}/    # The pipeline
│   │   ├── subscribe/{,confirm}/         # Double opt-in
│   │   ├── unsubscribe/                  # One-click unsub
│   │   └── stripe/{checkout,webhook}/    # Paid tier
│   ├── archive/                          # Past issues index
│   ├── issue/[date]/                     # Public permalinks
│   ├── subscribe/                        # Signup page
│   └── page.tsx                          # Landing
├── components/email/TapeIssue.tsx        # The newspaper itself
├── lib/
│   ├── db/                               # Supabase client + types
│   ├── providers/                        # Data source integrations + ingest workers
│   ├── email/                            # Load + lead headline generation
│   └── utils/                            # Formatting, calendar, auth
├── supabase/migrations/                  # SQL schema (run with `supabase db push`)
├── scripts/                              # Local CLI helpers
└── vercel.json                           # Cron schedule
```

## Editorial principles

These are guardrails for any future contributor:

1. **No charts.** Email clients render them inconsistently. Numbers, set in monospace, in a table.
2. **Plain numerals.** No "Mn", "Bn". Use B and M. 12-hour-style dates only in the dateline.
3. **Tabular numerics everywhere.** Set `font-variant-numeric: tabular-nums` on anything that's a number.
4. **Em-dash minus (`−`), not hyphen-minus.** Handled in `lib/utils/format.ts`.
5. **One quote per source.** When the lead references external commentary, paraphrase.
6. **No emojis.** Not in the email, not in the email subject, not anywhere.
7. **Numbers lead, words follow.** A row's first cell is its label; everything to the right is a number.

## License

MIT. Use as you'd like.

## Notes for future me

- **Watchlist personalization.** Schema already supports it (`subscribers.watchlist: text[]`). The render step would substitute *your* tickers into the movers table. Best paid-tier hook.
- **Sponsor slot.** One italicized line above the footer. Sell it directly, not programmatic.
- **PDF export.** Each issue → an A4 PDF download. Use Puppeteer against the permalink page; the typography is already designed for print.
- **Backfill.** Once Polygon and FRED histories are available, we can backfill arbitrary past dates by passing them to the ingest scripts.
- **Holiday calendar.** Update `lib/utils/calendar.ts` annually each fall when NYSE publishes the next year's schedule.
