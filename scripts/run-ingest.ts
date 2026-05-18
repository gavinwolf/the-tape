/**
 * Runs the full ingest pipeline locally for the prior trading day.
 * Useful for backfilling or debugging.
 *
 * Usage:
 *   npm run ingest:all              # most recent trading day
 *   npm run ingest:all -- 2026-05-14  # specific date
 */
import "dotenv/config";
import { ingestEquities } from "../lib/providers/ingest-equities";
import { ingestRates } from "../lib/providers/ingest-rates";
import { ingestFx } from "../lib/providers/ingest-fx";
import { ingestCommodities } from "../lib/providers/ingest-commodities";
import { ingestCrypto } from "../lib/providers/ingest-crypto";
import { priorTradingDay } from "../lib/utils/calendar";
import { createServiceClient } from "../lib/db/client";

async function main() {
  const arg = process.argv[2];
  const tradeDate = arg ?? priorTradingDay();
  console.log(`\n→ Ingesting for ${tradeDate}\n`);

  const db = createServiceClient();
  await db.from("issues").upsert(
    { trade_date: tradeDate, status: "pending" as const },
    { onConflict: "trade_date", ignoreDuplicates: true }
  );

  const tasks = [
    ["equities", ingestEquities],
    ["rates", ingestRates],
    ["fx", ingestFx],
    ["commodities", ingestCommodities],
    ["crypto", ingestCrypto],
  ] as const;

  for (const [name, fn] of tasks) {
    try {
      console.log(`  · ${name}...`);
      await fn(tradeDate);
      console.log(`    ✓ ${name}`);
    } catch (err) {
      console.error(`    ✗ ${name}:`, err);
    }
  }

  console.log("\n→ Done.\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
