import Link from "next/link";
import { createServiceClient } from "@/lib/db/client";
import { dateline } from "@/lib/utils/format";

export const revalidate = 3600;

export default async function ArchivePage() {
  const db = createServiceClient();
  const { data: issues } = await db
    .from("issues")
    .select("trade_date, lead_headline, lead_deck")
    .eq("status", "sent")
    .order("trade_date", { ascending: false })
    .limit(120);

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "60px 32px" }}>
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
            lineHeight: 1,
          }}
        >
          Archive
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
          Every issue, since the beginning.
        </p>
      </header>

      <div style={{ marginBottom: 24 }}>
        {(issues ?? []).map((iss) => (
          <article
            key={iss.trade_date}
            style={{
              padding: "16px 0",
              borderBottom: "1px dotted rgba(26,22,18,0.2)",
            }}
          >
            <div
              style={{
                fontSize: 10,
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                color: "var(--muted)",
                marginBottom: 4,
              }}
            >
              {dateline(iss.trade_date)}
            </div>
            <h2
              style={{
                fontFamily: "'Old Standard TT', serif",
                fontSize: 18,
                fontWeight: 700,
                lineHeight: 1.3,
              }}
            >
              <Link
                href={`/issue/${iss.trade_date}`}
                style={{ textDecoration: "none" }}
              >
                {iss.lead_headline ?? `Issue of ${iss.trade_date}`}
              </Link>
            </h2>
            {iss.lead_deck && (
              <p
                style={{
                  fontFamily: "'Old Standard TT', serif",
                  fontStyle: "italic",
                  fontSize: 13,
                  color: "var(--muted)",
                  marginTop: 4,
                }}
              >
                {iss.lead_deck}
              </p>
            )}
          </article>
        ))}
      </div>

      <p style={{ textAlign: "center", marginTop: 32 }}>
        <Link
          href="/"
          style={{
            fontSize: 11,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            color: "var(--muted)",
          }}
        >
          ← Back to The Tape
        </Link>
      </p>
    </main>
  );
}
