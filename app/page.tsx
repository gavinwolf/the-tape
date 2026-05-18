import Link from "next/link";
import { createServiceClient } from "@/lib/db/client";
import { dateline } from "@/lib/utils/format";

export const revalidate = 300;

async function getLatestIssue() {
  const db = createServiceClient();
  const { data } = await db
    .from("issues")
    .select("trade_date, lead_headline, lead_deck")
    .eq("status", "sent")
    .order("trade_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
}

export default async function HomePage() {
  const latest = await getLatestIssue();

  return (
    <main
      style={{
        maxWidth: 720,
        margin: "0 auto",
        padding: "60px 32px",
        fontFamily: "'JetBrains Mono', ui-monospace, monospace",
      }}
    >
      {/* Masthead */}
      <header
        style={{
          borderTop: "4px double var(--ink)",
          borderBottom: "4px double var(--ink)",
          padding: "20px 0 16px",
          textAlign: "center",
          marginBottom: 40,
        }}
      >
        <h1
          style={{
            fontFamily: "'Old Standard TT', serif",
            fontSize: 64,
            fontWeight: 700,
            lineHeight: 1,
            marginBottom: 8,
          }}
        >
          The Tape
        </h1>
        <p
          style={{
            fontFamily: "'Old Standard TT', serif",
            fontStyle: "italic",
            fontSize: 14,
            color: "var(--muted)",
          }}
        >
          A daily ledger of the world's prices &amp; what moved them
        </p>
      </header>

      {/* The pitch */}
      <section style={{ marginBottom: 48, lineHeight: 1.7 }}>
        <p style={{ marginBottom: 16 }}>
          One email. Every weekday at 5:00am Eastern. The prior session's close,
          set in newspaper type — equities, the Treasury curve, FX, commodities,
          crypto, earnings, and the week ahead.
        </p>
        <p style={{ marginBottom: 16 }}>
          No charts that won't load in email. No autoplay video. No "TOP 10
          STOCKS." Just the tape, rendered with care.
        </p>
        <p style={{ color: "var(--muted)", fontStyle: "italic" }}>
          Like the sports page you used to read, for the part of the paper that
          mattered most.
        </p>
      </section>

      {/* Latest headline */}
      {latest && (
        <section
          style={{
            borderTop: "1px solid var(--ink)",
            borderBottom: "1px solid var(--ink)",
            padding: "24px 0",
            margin: "40px 0",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontSize: 10,
              letterSpacing: "0.25em",
              textTransform: "uppercase",
              color: "var(--muted)",
              marginBottom: 8,
            }}
          >
            Latest issue — {dateline(latest.trade_date)}
          </div>
          <h2
            style={{
              fontFamily: "'Old Standard TT', serif",
              fontSize: 24,
              fontWeight: 700,
              lineHeight: 1.2,
            }}
          >
            <Link
              href={`/issue/${latest.trade_date}`}
              style={{ textDecoration: "none" }}
            >
              {latest.lead_headline}
            </Link>
          </h2>
          {latest.lead_deck && (
            <p
              style={{
                fontFamily: "'Old Standard TT', serif",
                fontStyle: "italic",
                fontSize: 14,
                color: "var(--muted)",
                marginTop: 8,
              }}
            >
              {latest.lead_deck}
            </p>
          )}
        </section>
      )}

      {/* Subscribe form */}
      <section style={{ margin: "48px 0", textAlign: "center" }}>
        <form action="/subscribe" method="get">
          <input
            type="email"
            name="email"
            placeholder="you@example.com"
            required
            style={{
              padding: "10px 14px",
              fontSize: 14,
              fontFamily: "inherit",
              border: "2px solid var(--ink)",
              background: "var(--paper)",
              color: "var(--ink)",
              width: 280,
              marginRight: 8,
            }}
          />
          <button
            type="submit"
            style={{
              padding: "10px 20px",
              fontSize: 11,
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              fontWeight: 600,
              border: "2px solid var(--ink)",
              background: "var(--ink)",
              color: "var(--paper)",
            }}
          >
            Subscribe
          </button>
        </form>
        <p
          style={{
            marginTop: 16,
            fontSize: 11,
            color: "var(--muted)",
            letterSpacing: "0.05em",
          }}
        >
          Free tier covers equities, rates, FX, commodities, and crypto.
          <br />
          Paid tier ($10/mo) adds earnings, the week ahead, and unusual options.
        </p>
      </section>

      {/* Footer */}
      <footer
        style={{
          marginTop: 64,
          paddingTop: 16,
          borderTop: "4px double var(--ink)",
          textAlign: "center",
          fontSize: 10,
          color: "var(--muted)",
          letterSpacing: "0.05em",
          lineHeight: 1.6,
        }}
      >
        <Link
          href="/archive"
          style={{ color: "var(--muted)", textDecoration: "underline" }}
        >
          ARCHIVE
        </Link>
        {"   ·   "}
        <Link
          href="/subscribe"
          style={{ color: "var(--muted)", textDecoration: "underline" }}
        >
          SUBSCRIBE
        </Link>
        <p style={{ marginTop: 16 }}>
          Sources: exchange settle, FRED, ICE, CoinGecko, Polygon. Nothing
          herein is investment advice.
        </p>
      </footer>
    </main>
  );
}
