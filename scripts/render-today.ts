/**
 * Renders the current day's issue to disk for visual review.
 *
 * Usage:
 *   npm run render:today
 *   npm run render:today -- 2026-05-14
 *
 * Outputs:
 *   .tmp/issue-<date>.html
 */
import "./load-env";
import { render } from "@react-email/render";
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { loadIssue } from "../lib/email/load-issue";
import { buildDemoIssue } from "../lib/email/demo-issue";
import { generateLead } from "../lib/email/generate-lead";
import { TapeIssue } from "../components/email/TapeIssue";
import { priorTradingDay } from "../lib/utils/calendar";

async function main() {
  const arg = process.argv[2];
  const tradeDate = arg ?? priorTradingDay();
  console.log(`\n→ Rendering ${tradeDate}\n`);

  let data = await loadIssue(tradeDate);
  if (!data) {
    console.log("  · No DB issue data — using demo bundle");
    data = buildDemoIssue(tradeDate);
  }

  let lead: { kicker: string; headline: string; deck: string };
  try {
    lead = await generateLead(tradeDate);
  } catch {
    lead = {
      kicker: "— The Close —",
      headline: data.issue.lead_headline ?? `The Tape · ${tradeDate}`,
      deck: data.issue.lead_deck ?? "",
    };
  }
  console.log(`  · Headline: "${lead.headline}"`);
  data.issue.lead_kicker = lead.kicker;
  data.issue.lead_headline = lead.headline;
  data.issue.lead_deck = lead.deck;

  const html = await render(TapeIssue({ data }));

  mkdirSync(".tmp", { recursive: true });
  writeFileSync(resolve(`.tmp/issue-${tradeDate}.html`), html);

  console.log(`  · Wrote .tmp/issue-${tradeDate}.html\n`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
