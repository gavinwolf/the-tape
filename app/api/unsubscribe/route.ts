import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/db/client";

export const dynamic = "force-dynamic";

async function process(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "missing token" }, { status: 400 });
  }

  const db = createServiceClient();
  const { data: sub } = await db
    .from("subscribers")
    .select("id, email")
    .eq("unsubscribe_token", token)
    .maybeSingle();

  if (!sub) {
    return NextResponse.redirect(new URL("/unsubscribe?status=invalid", req.url));
  }

  await db.from("subscribers").update({ status: "unsubscribed" }).eq("id", sub.id);
  return NextResponse.redirect(new URL("/unsubscribe?status=ok", req.url));
}

// Gmail and Apple Mail send POST for List-Unsubscribe one-click
export async function GET(req: NextRequest) {
  return process(req);
}
export async function POST(req: NextRequest) {
  return process(req);
}
