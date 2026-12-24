import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createPublicServerClient } from "@/lib/db/client";

const SubscribeSchema = z.object({
  email: z.string().email().max(254),
  source: z.string().optional(),
});

export const dynamic = "force-dynamic";

/**
 * Free subscribe — no outbound email for now.
 * Saves the address and confirms immediately (double opt-in via Resend later).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = SubscribeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const db = await createPublicServerClient();

    const { data, error } = await db.rpc("request_subscription", {
      p_email: email,
    });

    if (error) {
      console.error("[subscribe] rpc error:", error);
      const hint =
        error.code === "PGRST202"
          ? "Subscribe function not found. Re-run subscribe_rpc.sql in Supabase SQL Editor, then: NOTIFY pgrst, 'reload schema';"
          : error.message.includes("gen_random_bytes")
            ? "Database needs updated subscribe functions. Re-run subscribe_rpc.sql in Supabase SQL Editor."
            : error.message;
      return NextResponse.json({ error: hint }, { status: 500 });
    }

    const result = data as {
      status: string;
      confirmation_token?: string;
    };

    if (result.status === "already_subscribed") {
      return NextResponse.json({ ok: true, status: "already_subscribed" });
    }

    const token = result.confirmation_token;
    if (!token) {
      return NextResponse.json({ error: "Subscription failed." }, { status: 500 });
    }

    const { error: confirmError } = await db.rpc("confirm_subscription", {
      p_token: token,
    });

    if (confirmError) {
      console.error("[subscribe] confirm error:", confirmError);
      return NextResponse.json({ error: "Could not confirm subscription." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, status: "confirmed" });
  } catch (err) {
    console.error("[subscribe]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
