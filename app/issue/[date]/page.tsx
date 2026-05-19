import { notFound } from "next/navigation";
import { createPublicServerClient } from "@/lib/db/client";
import type { Issue } from "@/lib/db/types";

export const revalidate = 3600;

interface Params {
  params: { date: string };
}

/**
 * Public permalink: /issue/2026-05-15
 *
 * We serve the already-rendered html_free from the issues row.
 * Serves the rendered issue HTML from the issues row.
 */
export default async function IssuePage({ params }: Params) {
  const db = createPublicServerClient();
  const { data: issue } = await db
    .from("issues")
    .select("html_free, status, trade_date")
    .eq("trade_date", params.date)
    .single<Issue>();

  if (!issue || (issue.status !== "sent" && issue.status !== "ready")) {
    notFound();
  }

  if (!issue.html_free) {
    notFound();
  }

  return (
    <div
      className="issue-content"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: issue.html_free }}
    />
  );
}

export async function generateMetadata({ params }: Params) {
  const db = createPublicServerClient();
  const { data: issue } = await db
    .from("issues")
    .select("lead_headline, lead_deck, trade_date")
    .eq("trade_date", params.date)
    .single();
  return {
    title: issue?.lead_headline
      ? `${issue.lead_headline} · The Tape`
      : `The Tape · ${params.date}`,
    description: issue?.lead_deck ?? "Daily markets digest",
  };
}
