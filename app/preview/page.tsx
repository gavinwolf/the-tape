import Link from "next/link";
import { redirect } from "next/navigation";
import { createPublicServerClient } from "@/lib/db/client";
import { buildDemoIssue } from "@/lib/email/demo-issue";
import { renderIssueHtml } from "@/lib/email/render-issue-html";
import { priorTradingDay } from "@/lib/utils/calendar";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: { date?: string; demo?: string };
}

export default async function PreviewPage({ searchParams }: Props) {
  const useDemo = searchParams.demo === "1";
  const tradeDate = searchParams.date ?? priorTradingDay();

  if (!useDemo) {
    const db = createPublicServerClient();
    const { data: published } = await db
      .from("issues")
      .select("trade_date, html_free, status")
      .eq("trade_date", tradeDate)
      .in("status", ["sent", "ready"])
      .maybeSingle();

    if (published?.html_free) {
      redirect(`/issue/${tradeDate}`);
    }
  }

  const data = buildDemoIssue(tradeDate);
  const html = await renderIssueHtml(data);

  return (
    <>
      <nav
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          background: "var(--paper)",
          borderBottom: "1px solid var(--ink)",
          padding: "10px 16px",
          fontSize: 11,
          display: "flex",
          gap: 16,
          alignItems: "center",
        }}
      >
        <Link href="/" style={{ color: "var(--muted)" }}>
          ← Home
        </Link>
        <span style={{ color: "var(--muted)" }}>Sample issue · {tradeDate}</span>
      </nav>
      <div
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </>
  );
}
