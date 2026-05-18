import { NextRequest, NextResponse } from "next/server";
import { render } from "@react-email/render";
import { verifyCron } from "@/lib/utils/auth-cron";
import { priorTradingDay } from "@/lib/utils/calendar";
import { createServiceClient } from "@/lib/db/client";
import { loadIssue } from "@/lib/email/load-issue";
import { generateLead } from "@/lib/email/generate-lead";
import { TapeIssue } from "@/components/email/TapeIssue";

export const maxDuration = 120;
export const dynamic = "force-dynamic";

/**
 * 4:45am ET daily.
 *
 *   1. Generate the lead headline (one Claude call)
 *   2. Load the issue's data bundle
 *   3. Render both free and paid HTML versions
 *   4. Stash both in the issues row
 *   5. Mark status = 'ready' so the send cron picks it up
 */
export async function GET(req: NextRequest) {
  const auth = verifyCron(req);
  if (!auth.ok) return NextResponse.json({ error: auth.reason }, { status: 401 });

  const tradeDate = priorTradingDay();
  const db = createServiceClient();

  try {
    await db
      .from("issues")
      .update({ status: "rendering" })
      .eq("trade_date", tradeDate);

    // 1. Lead headline
    const lead = await generateLead(tradeDate);

    await db
      .from("issues")
      .update({
        lead_kicker: lead.kicker,
        lead_headline: lead.headline,
        lead_deck: lead.deck,
      })
      .eq("trade_date", tradeDate);

    // 2. Load
    const data = await loadIssue(tradeDate);
    if (!data) throw new Error("Issue not found after lead generation");

    // 3. Render
    const htmlFree = await render(TapeIssue({ data, tier: "free" }));
    const htmlPaid = await render(TapeIssue({ data, tier: "paid" }));

    // 4. Persist
    await db
      .from("issues")
      .update({
        status: "ready",
        html_free: htmlFree,
        html_paid: htmlPaid,
        rendered_at: new Date().toISOString(),
      })
      .eq("trade_date", tradeDate);

    return NextResponse.json({
      trade_date: tradeDate,
      lead: lead.headline,
      bytes_free: htmlFree.length,
      bytes_paid: htmlPaid.length,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[render]", msg);
    await db
      .from("issues")
      .update({ status: "failed", error: msg })
      .eq("trade_date", tradeDate);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
