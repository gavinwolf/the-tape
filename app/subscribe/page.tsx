"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

export default function SubscribePage() {
  const params = useSearchParams();
  const status = params.get("status");
  const presetEmail = params.get("email") ?? "";

  const [email, setEmail] = useState(presetEmail);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handleFreeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (json.ok) {
        setResult(
          json.status === "already_subscribed"
            ? "You're already on the list."
            : "Check your inbox to confirm."
        );
      } else {
        setResult(json.error ?? "Something went wrong.");
      }
    } catch {
      setResult("Network error. Try again.");
    }
    setLoading(false);
  }

  async function handlePaidCheckout(interval: "monthly" | "annual") {
    if (!email) return setResult("Enter your email first.");
    setLoading(true);
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, interval }),
    });
    const json = await res.json();
    if (json.url) window.location.href = json.url;
    else {
      setResult(json.error ?? "Checkout failed.");
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        maxWidth: 560,
        margin: "0 auto",
        padding: "60px 32px",
        fontFamily: "'JetBrains Mono', ui-monospace, monospace",
      }}
    >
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
            fontSize: 48,
            fontWeight: 700,
          }}
        >
          Subscribe
        </h1>
        <p
          style={{
            fontFamily: "'Old Standard TT', serif",
            fontStyle: "italic",
            fontSize: 13,
            color: "var(--muted)",
            marginTop: 6,
          }}
        >
          Delivered every weekday at 5am Eastern.
        </p>
      </header>

      {status === "confirmed" && (
        <Banner kind="success">
          You're confirmed. The next issue arrives at 5am Eastern.
        </Banner>
      )}
      {status === "paid" && (
        <Banner kind="success">
          Welcome to the full edition. Earnings, the week ahead, and unusual
          options arrive in your next issue.
        </Banner>
      )}
      {status === "invalid" && (
        <Banner kind="error">That link is invalid or has expired.</Banner>
      )}

      <form onSubmit={handleFreeSubmit} style={{ marginBottom: 40 }}>
        <label
          style={{
            display: "block",
            fontSize: 10,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            color: "var(--muted)",
            marginBottom: 8,
          }}
        >
          Email
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          style={{
            width: "100%",
            padding: "10px 14px",
            fontSize: 14,
            fontFamily: "inherit",
            border: "2px solid var(--ink)",
            background: "var(--paper)",
            color: "var(--ink)",
            marginBottom: 16,
          }}
        />

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="submit"
            disabled={loading}
            style={btn(true)}
          >
            {loading ? "..." : "Subscribe Free"}
          </button>
          <button
            type="button"
            onClick={() => handlePaidCheckout("monthly")}
            disabled={loading}
            style={btn(false)}
          >
            Upgrade · $10/mo
          </button>
          <button
            type="button"
            onClick={() => handlePaidCheckout("annual")}
            disabled={loading}
            style={btn(false)}
          >
            Annual · $99
          </button>
        </div>
      </form>

      {result && <Banner kind="info">{result}</Banner>}

      <section
        style={{
          marginTop: 48,
          padding: 24,
          border: "1px solid var(--ink)",
          background: "rgba(26,22,18,0.03)",
        }}
      >
        <h3
          style={{
            fontFamily: "'Old Standard TT', serif",
            fontSize: 16,
            fontWeight: 700,
            marginBottom: 12,
          }}
        >
          What's in each issue
        </h3>
        <ul
          style={{
            listStyle: "none",
            fontSize: 12,
            lineHeight: 1.8,
            color: "var(--ink)",
          }}
        >
          <li>· Index closes, breadth, sector performance</li>
          <li>· Top movers by dollar volume</li>
          <li>· The full Treasury curve, credit spreads, Fed funds pricing</li>
          <li>· FX majors and EM crosses, DXY</li>
          <li>· Energy, metals, grains</li>
          <li>· Crypto majors, ETF flows, perp funding</li>
          <li style={{ color: "var(--muted)", marginTop: 8 }}>
            Paid tier adds:
          </li>
          <li>· After-the-bell earnings, EPS A vs E, revenue, AH price</li>
          <li>· Week-ahead economic calendar with consensus &amp; importance</li>
          <li>· Unusual options activity ranked by Vol/OI</li>
        </ul>
      </section>
    </main>
  );
}

function btn(primary: boolean): React.CSSProperties {
  return {
    padding: "10px 18px",
    fontSize: 11,
    letterSpacing: "0.15em",
    textTransform: "uppercase",
    fontWeight: 600,
    border: "2px solid var(--ink)",
    background: primary ? "var(--ink)" : "var(--paper)",
    color: primary ? "var(--paper)" : "var(--ink)",
    fontFamily: "inherit",
  };
}

function Banner({
  kind,
  children,
}: {
  kind: "success" | "error" | "info";
  children: React.ReactNode;
}) {
  const colors = {
    success: { bg: "rgba(13,92,46,0.08)", border: "var(--green)" },
    error: { bg: "rgba(160,27,27,0.08)", border: "var(--red)" },
    info: { bg: "rgba(26,22,18,0.04)", border: "var(--ink)" },
  }[kind];
  return (
    <div
      style={{
        padding: "12px 16px",
        marginBottom: 24,
        border: `1px solid ${colors.border}`,
        background: colors.bg,
        fontSize: 12,
      }}
    >
      {children}
    </div>
  );
}
