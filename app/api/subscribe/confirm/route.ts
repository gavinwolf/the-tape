import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/db/client";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(new URL("/subscribe?status=invalid", req.url));
  }

  const db = createServiceClient();
  const { data: sub } = await db
    .from("subscribers")
    .select("id, confirmed_at")
    .eq("confirmation_token", token)
    .maybeSingle();

  if (!sub) {
    return NextResponse.redirect(new URL("/subscribe?status=invalid", req.url));
  }

  await db
    .from("subscribers")
    .update({
      confirmed_at: sub.confirmed_at ?? new Date().toISOString(),
      confirmation_token: null,
    })
    .eq("id", sub.id);

  return NextResponse.redirect(new URL("/subscribe?status=confirmed", req.url));
}
