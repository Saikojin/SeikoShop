import { NextRequest, NextResponse } from "next/server";
import { runAndDeliverWeeklyDigest } from "@/lib/queries";

export async function POST(req: NextRequest) {
  const expectedSecret = process.env.CRON_SECRET || "dev-cron-secret";
  const provided = req.headers.get("x-cron-secret");

  if (!provided || provided !== expectedSecret) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const result = await runAndDeliverWeeklyDigest({ force: false });
  return NextResponse.json(result);
}
