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
      <nav className="preview-nav">
        <Link href="/" style={{ color: "var(--muted)" }}>
          ← Home
        </Link>
        <span style={{ color: "var(--muted)" }}>Sample issue · {tradeDate}</span>
      </nav>
      <div
        className="issue-content"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </>
  );
}
