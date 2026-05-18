/**
 * Renders the current day's issue to disk for visual review.
 *
 * Usage:
 *   npm run render:today
 *   npm run render:today -- 2026-05-14
 *
 * Outputs:
 *   .tmp/issue-<date>-free.html
 *   .tmp/issue-<date>-paid.html
 */
import "dotenv/config";
import { render } from "@react-email/render";
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { loadIssue } from "../lib/email/load-issue";
import { generateLead } from "../lib/email/generate-lead";
import { TapeIssue } from "../components/email/TapeIssue";
import { priorTradingDay } from "../lib/utils/calendar";

async function main() {
  const arg = process.argv[2];
  const tradeDate = arg ?? priorTradingDay();
  console.log(`\n→ Rendering ${tradeDate}\n`);

  const lead = await generateLead(tradeDate);
  console.log(`  · Headline: "${lead.headline}"`);

  const data = await loadIssue(tradeDate);
  if (!data) throw new Error("No issue data");
  data.issue.lead_kicker = lead.kicker;
  data.issue.lead_headline = lead.headline;
  data.issue.lead_deck = lead.deck;

  const htmlFree = await render(TapeIssue({ data, tier: "free" }));
  const htmlPaid = await render(TapeIssue({ data, tier: "paid" }));

  mkdirSync(".tmp", { recursive: true });
  writeFileSync(resolve(`.tmp/issue-${tradeDate}-free.html`), htmlFree);
  writeFileSync(resolve(`.tmp/issue-${tradeDate}-paid.html`), htmlPaid);

  console.log(`  · Wrote .tmp/issue-${tradeDate}-{free,paid}.html\n`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
