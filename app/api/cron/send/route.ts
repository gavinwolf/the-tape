import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { verifyCron } from "@/lib/utils/auth-cron";
import { priorTradingDay } from "@/lib/utils/calendar";
import { createServiceClient } from "@/lib/db/client";
import { dateline } from "@/lib/utils/format";
import type { Subscriber, Issue } from "@/lib/db/types";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const BATCH_SIZE = 100;        // Resend's batch endpoint cap
const RATE_LIMIT_PER_SEC = 10; // Resend default

/**
 * 5:00am ET daily.
 *
 * Reads the rendered issue, fetches all active confirmed subscribers,
 * batches them, and sends via Resend. Each batch is one API call.
 *
 * Personalization: we substitute {{UNSUB_TOKEN}} per recipient. For
 * paid-tier subscribers, we send the paid HTML; otherwise the free.
 *
 * Idempotency: we write a row to send_log per (issue, subscriber).
 * If the cron retries, we skip subscribers already logged.
 */
export async function GET(req: NextRequest) {
  const auth = verifyCron(req);
  if (!auth.ok) return NextResponse.json({ error: auth.reason }, { status: 401 });

  const tradeDate = priorTradingDay();
  const db = createServiceClient();
  const resend = new Resend(process.env.RESEND_API_KEY);

  const { data: issue } = await db
    .from("issues")
    .select("*")
    .eq("trade_date", tradeDate)
    .single<Issue>();

  if (!issue) return NextResponse.json({ error: "no issue" }, { status: 404 });
  if (issue.status !== "ready" && issue.status !== "sent") {
    return NextResponse.json({ error: `issue status is ${issue.status}` }, { status: 409 });
  }

  // Already-sent subscriber IDs (idempotency)
  const { data: alreadySent } = await db
    .from("send_log")
    .select("subscriber_id")
    .eq("trade_date", tradeDate);
  const sentSet = new Set((alreadySent ?? []).map((r) => r.subscriber_id));

  // Active confirmed subscribers
  const { data: subscribers } = await db
    .from("subscribers")
    .select("*")
    .eq("status", "active")
    .not("confirmed_at", "is", null)
    .returns<Subscriber[]>();

  if (!subscribers || subscribers.length === 0) {
    return NextResponse.json({ trade_date: tradeDate, sent: 0, note: "no subscribers" });
  }

  const pending = subscribers.filter((s) => !sentSet.has(s.id));
  const subject = `The Tape · ${dateline(tradeDate)}`;
  let freeCount = 0;
  let paidCount = 0;
  const errors: Array<{ email: string; error: string }> = [];

  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const batch = pending.slice(i, i + BATCH_SIZE);

    const payloads = batch.map((s) => {
      const html = (s.plan === "paid" ? issue.html_paid : issue.html_free) ?? "";
      // Personalize: swap in unsubscribe token
      const personalized = html.replace(/{{UNSUB_TOKEN}}/g, s.unsubscribe_token);
      return {
        from: process.env.EMAIL_FROM ?? "The Tape <issue@thetape.email>",
        to: s.email,
        subject,
        html: personalized,
        replyTo: process.env.EMAIL_REPLY_TO,
        headers: {
          "List-Unsubscribe": `<${process.env.NEXT_PUBLIC_SITE_URL}/unsubscribe?token=${s.unsubscribe_token}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      };
    });

    try {
      const result = await resend.batch.send(payloads);
      // Map Resend results back to subscribers and log
      const logRows = batch.map((s, idx) => {
        const r = result.data?.data?.[idx];
        return {
          trade_date: tradeDate,
          subscriber_id: s.id,
          resend_id: r?.id ?? null,
          status: r?.id ? "sent" : "failed",
          error: r?.id ? null : "no resend id returned",
        };
      });
      await db.from("send_log").insert(logRows);

      for (const s of batch) {
        if (s.plan === "paid") paidCount++;
        else freeCount++;
      }

      // Respect rate limit (10/sec on default plan, 100 emails per batch
      // call counts as ~10 sends/sec quota — safe to delay 1s between batches)
      if (i + BATCH_SIZE < pending.length) {
        await new Promise((r) => setTimeout(r, 1100));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      for (const s of batch) errors.push({ email: s.email, error: msg });
    }
  }

  await db
    .from("issues")
    .update({
      status: "sent",
      sent_at: new Date().toISOString(),
      free_recipients: freeCount,
      paid_recipients: paidCount,
    })
    .eq("trade_date", tradeDate);

  return NextResponse.json({
    trade_date: tradeDate,
    sent: freeCount + paidCount,
    free: freeCount,
    paid: paidCount,
    errors: errors.length,
  });
}

void RATE_LIMIT_PER_SEC; // referenced for docs; unused at runtime since we sleep between batches
