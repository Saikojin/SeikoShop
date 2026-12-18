import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  computeLiveWeeklyDigest,
  getRecentMockEmails,
  runAndDeliverWeeklyDigest,
} from "@/lib/queries";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [report, emails] = await Promise.all([
    computeLiveWeeklyDigest(new Date()),
    getRecentMockEmails(25),
  ]);

  return NextResponse.json({ report, emails });
}

export async function POST() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runAndDeliverWeeklyDigest({ force: true });
  return NextResponse.json(result);
}
