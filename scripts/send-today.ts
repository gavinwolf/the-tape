/**
 * Sends the current day's issue to all active subscribers.
 *
 * Usage:
 *   npm run send:today
 *   npm run send:today -- 2026-05-14
 *
 * This script mirrors the /api/cron/send endpoint but runs locally.
 * It requires RESEND_API_KEY to be set in .env.local.
 */
import "./load-env";
import { Resend } from "resend";
import { createServiceClient } from "../lib/db/client";
import { priorTradingDay } from "../lib/utils/calendar";
import { dateline } from "../lib/utils/format";
import type { Subscriber, Issue } from "../lib/db/types";

const BATCH_SIZE = 100;

async function main() {
  const arg = process.argv[2];
  const tradeDate = arg ?? priorTradingDay();
  console.log(`\n→ Sending issue for ${tradeDate}\n`);

  if (!process.env.RESEND_API_KEY) {
    console.error("  ✗ RESEND_API_KEY not set in environment");
    process.exit(1);
  }

  const db = createServiceClient();
  const resend = new Resend(process.env.RESEND_API_KEY);

  const { data: issue, error: issueError } = await db
    .from("issues")
    .select("*")
    .eq("trade_date", tradeDate)
    .single<Issue>();

  if (issueError || !issue) {
    console.error(`  ✗ No issue found for ${tradeDate}`);
    process.exit(1);
  }

  if (issue.status !== "ready" && issue.status !== "sent") {
    console.error(`  ✗ Issue status is "${issue.status}", expected "ready" or "sent"`);
    process.exit(1);
  }

  console.log(`  · Issue status: ${issue.status}`);
  console.log(`  · Headline: "${issue.lead_headline}"`);

  const { data: alreadySent } = await db
    .from("send_log")
    .select("subscriber_id")
    .eq("trade_date", tradeDate);
  const sentSet = new Set((alreadySent ?? []).map((r) => r.subscriber_id));

  const { data: subscribers } = await db
    .from("subscribers")
    .select("*")
    .eq("status", "active")
    .not("confirmed_at", "is", null)
    .returns<Subscriber[]>();

  if (!subscribers || subscribers.length === 0) {
    console.log("  · No active subscribers to send to");
    return;
  }

  const pending = subscribers.filter((s) => !sentSet.has(s.id));
  console.log(`  · Total subscribers: ${subscribers.length}`);
  console.log(`  · Already sent: ${sentSet.size}`);
  console.log(`  · Pending: ${pending.length}`);

  if (pending.length === 0) {
    console.log("\n  ✓ All subscribers already received this issue\n");
    return;
  }

  const subject = `The Tape · ${dateline(tradeDate)}`;
  let freeCount = 0;
  let paidCount = 0;
  const errors: Array<{ email: string; error: string }> = [];

  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const batch = pending.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(pending.length / BATCH_SIZE);
    console.log(`  · Sending batch ${batchNum}/${totalBatches} (${batch.length} recipients)`);

    const payloads = batch.map((s) => {
      const html = issue.html_free ?? "";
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

      if (i + BATCH_SIZE < pending.length) {
        await new Promise((r) => setTimeout(r, 1100));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`    ✗ Batch failed: ${msg}`);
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

  console.log(`\n  ✓ Sent to ${freeCount + paidCount} subscribers`);
  console.log(`    · Free: ${freeCount}`);
  console.log(`    · Paid: ${paidCount}`);
  if (errors.length > 0) {
    console.log(`    · Errors: ${errors.length}`);
  }
  console.log();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
