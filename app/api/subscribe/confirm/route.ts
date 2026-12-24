import { NextRequest, NextResponse } from "next/server";
import { createPublicServerClient } from "@/lib/db/client";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(new URL("/subscribe?status=invalid", req.url));
  }

  const db = await createPublicServerClient();
  const { data: ok, error } = await db.rpc("confirm_subscription", {
    p_token: token,
  });

  if (error || !ok) {
    return NextResponse.redirect(new URL("/subscribe?status=invalid", req.url));
  }

  return NextResponse.redirect(new URL("/subscribe?status=confirmed", req.url));
}
