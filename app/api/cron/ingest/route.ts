import { NextRequest, NextResponse } from "next/server";
import { verifyCron } from "@/lib/utils/auth-cron";
import { priorTradingDay } from "@/lib/utils/calendar";
import { createServiceClient } from "@/lib/db/client";
import { ingestEquities } from "@/lib/providers/ingest-equities";
import { ingestRates } from "@/lib/providers/ingest-rates";
import { ingestFx } from "@/lib/providers/ingest-fx";
import { ingestCommodities } from "@/lib/providers/ingest-commodities";
import { ingestCrypto } from "@/lib/providers/ingest-crypto";

export const maxDuration = 300; // 5 minutes
export const dynamic = "force-dynamic";

/**
 * 4:30am ET daily.
 *
 * Pulls prior-session data from all five providers in parallel,
 * upserts to Postgres, marks the issue row as 'pending' so the
 * render cron picks it up at 4:45am.
 */
export async function GET(req: NextRequest) {
  const auth = verifyCron(req);
  if (!auth.ok) return NextResponse.json({ error: auth.reason }, { status: 401 });

  const tradeDate = priorTradingDay();
  const db = createServiceClient();

  // Create the issue row if it doesn't exist
  await db.from("issues").upsert(
    {
      trade_date: tradeDate,
      status: "pending" as const,
    },
    { onConflict: "trade_date", ignoreDuplicates: true }
  );

  const results: Record<string, { ok: boolean; error?: string }> = {};

  const tasks: Array<[string, () => Promise<void>]> = [
    ["equities", () => ingestEquities(tradeDate)],
    ["rates", () => ingestRates(tradeDate)],
    ["fx", () => ingestFx(tradeDate)],
    ["commodities", () => ingestCommodities(tradeDate)],
    ["crypto", () => ingestCrypto(tradeDate)],
  ];

  await Promise.all(
    tasks.map(async ([name, fn]) => {
      try {
        await fn();
        results[name] = { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[ingest:${name}]`, msg);
        results[name] = { ok: false, error: msg };
      }
    })
  );

  return NextResponse.json({ trade_date: tradeDate, results });
}
