import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { createServiceClient } from "@/lib/db/client";
import crypto from "node:crypto";

const SubscribeSchema = z.object({
  email: z.string().email().max(254),
  source: z.string().optional(),
});

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = SubscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const db = createServiceClient();
  const resend = new Resend(process.env.RESEND_API_KEY);

  // Reactivate if already exists
  const { data: existing } = await db
    .from("subscribers")
    .select("id, status, confirmed_at, confirmation_token, unsubscribe_token")
    .eq("email", email)
    .maybeSingle();

  if (existing?.confirmed_at && existing.status === "active") {
    return NextResponse.json({ ok: true, status: "already_subscribed" });
  }

  const confirmationToken = crypto.randomBytes(24).toString("hex");

  if (existing) {
    await db
      .from("subscribers")
      .update({
        status: "active",
        confirmation_token: confirmationToken,
      })
      .eq("id", existing.id);
  } else {
    await db.from("subscribers").insert({
      email,
      status: "active",
      confirmation_token: confirmationToken,
    });
  }

  // Send confirmation email
  const confirmUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/api/subscribe/confirm?token=${confirmationToken}`;

  await resend.emails.send({
    from: process.env.EMAIL_FROM ?? "The Tape <issue@thetape.email>",
    to: email,
    subject: "Confirm your subscription to The Tape",
    html: confirmationEmail(confirmUrl),
  });

  return NextResponse.json({ ok: true, status: "pending_confirmation" });
}

function confirmationEmail(confirmUrl: string): string {
  return `<!DOCTYPE html>
<html><body style="font-family: Georgia, serif; max-width: 480px; margin: 40px auto; padding: 24px; color: #1a1612; background: #f4f0e6;">
  <h1 style="font-size: 32px; font-weight: 700; margin-bottom: 8px;">The Tape</h1>
  <p style="font-style: italic; color: #6b6357; margin-top: 0;">One click to confirm your subscription.</p>
  <p>Click the link below to confirm. After that, you'll receive a fresh issue every weekday at 5am Eastern.</p>
  <p style="margin: 32px 0;">
    <a href="${confirmUrl}" style="display: inline-block; padding: 12px 24px; border: 2px solid #1a1612; color: #1a1612; text-decoration: none; font-family: ui-monospace, monospace; font-size: 12px; letter-spacing: 0.15em; text-transform: uppercase; font-weight: 600;">Confirm subscription</a>
  </p>
  <p style="font-size: 11px; color: #6b6357;">If you didn't sign up for The Tape, just ignore this email.</p>
</body></html>`;
}
