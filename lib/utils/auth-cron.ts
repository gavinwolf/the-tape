import { NextRequest } from "next/server";

/**
 * Authenticates a cron request from Vercel.
 *
 * Vercel cron sends `Authorization: Bearer <CRON_SECRET>` if you
 * set CRON_SECRET in env. We use the same secret to allow manual
 * invocation via curl during testing.
 */
export function verifyCron(req: NextRequest): { ok: true } | { ok: false; reason: string } {
  const secret = process.env.CRON_SECRET;
  if (!secret) return { ok: false, reason: "CRON_SECRET not configured" };

  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) {
    return { ok: false, reason: "unauthorized" };
  }
  return { ok: true };
}
