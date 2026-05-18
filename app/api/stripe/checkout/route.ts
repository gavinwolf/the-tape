import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createServiceClient } from "@/lib/db/client";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { email, interval } = (await req.json()) as { email: string; interval: "monthly" | "annual" };
  if (!email) return NextResponse.json({ error: "email required" }, { status: 400 });

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-09-30.acacia" });
  const db = createServiceClient();

  // Look up or create subscriber
  const { data: existing } = await db
    .from("subscribers")
    .select("id, stripe_customer_id")
    .eq("email", email.toLowerCase())
    .maybeSingle();

  let customerId = existing?.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({ email });
    customerId = customer.id;
    if (existing) {
      await db
        .from("subscribers")
        .update({ stripe_customer_id: customerId })
        .eq("id", existing.id);
    }
  }

  const priceId =
    interval === "annual"
      ? process.env.STRIPE_PRICE_ID_ANNUAL
      : process.env.STRIPE_PRICE_ID_MONTHLY;

  if (!priceId) return NextResponse.json({ error: "price not configured" }, { status: 500 });

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/subscribe?status=paid`,
    cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/subscribe?status=cancelled`,
    allow_promotion_codes: true,
    metadata: { email },
  });

  return NextResponse.json({ url: session.url });
}
