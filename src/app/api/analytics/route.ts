import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import { analyticsEvents } from "@/db/schema";

const eventSchema = z.object({
  eventType: z.enum([
    "artwork_view",
    "product_select",
    "add_to_cart",
    "checkout_start",
  ]),
  artworkId: z.string().uuid().optional(),
  themeSlug: z.string().max(80).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  }

  const db = await getDb();
  await ensureSeeded(db);

  const ip = req.headers.get("x-forwarded-for") || "local";
  const ua = req.headers.get("user-agent") || "ua";
  const dayBucket = new Date().toISOString().slice(0, 10);
  const sessionHash = crypto
    .createHash("sha256")
    .update(`${ip}:${ua}:${dayBucket}`)
    .digest("hex")
    .slice(0, 24);

  await db.insert(analyticsEvents).values({
    eventType: parsed.data.eventType,
    artworkId: parsed.data.artworkId ?? null,
    themeSlug: parsed.data.themeSlug ?? "unthemed",
    sessionHash,
    metadata: parsed.data.metadata ?? null,
  });

  return NextResponse.json({ ok: true });
}
