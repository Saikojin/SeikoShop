import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import { orders } from "@/db/schema";
import { sendEmailMessage, verifyMockWebhookSignature } from "@/lib/providers";

const podWebhookSchema = z.object({
  orderNumber: z.string().min(1),
  eventType: z.enum(["package_shipped", "package_delivered"]).default("package_shipped"),
  trackingNumber: z.string().optional(),
  trackingUrl: z.string().url().optional(),
});

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-mock-signature");
  const session = await getAdminSession();
  const signatureValid = verifyMockWebhookSignature(rawBody, signature);

  if (!session && !signatureValid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = podWebhookSchema.safeParse(JSON.parse(rawBody || "{}"));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid POD webhook." }, { status: 400 });
  }

  const db = await getDb();
  await ensureSeeded(db);

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, parsed.data.orderNumber))
    .limit(1);

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const trackingNumber =
    parsed.data.trackingNumber ||
    `940011189922${crypto.randomInt(10000000, 99999999)}`;
  const trackingUrl =
    parsed.data.trackingUrl ||
    `https://tools.usps.com/go/TrackConfirmAction?tLabels=${trackingNumber}`;
  const nextStatus =
    parsed.data.eventType === "package_delivered" ? "delivered" : "shipped";

  await db
    .update(orders)
    .set({
      status: nextStatus,
      trackingNumber,
      trackingUrl,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, order.id));

  await sendEmailMessage(db, {
    toEmail: order.guestEmail,
    subject: `SeikoShop Order ${order.orderNumber} ${
      nextStatus === "delivered" ? "Delivered" : "Shipped"
    }`,
    category: "shipment_update",
    textBody: `Your order ${order.orderNumber} is now ${nextStatus}.\nTracking number: ${trackingNumber}\nTracking link: ${trackingUrl}`,
    htmlBody: `<div style="background:#08080a;color:#faf7f2;font-family:system-ui,sans-serif;padding:24px;">
      <h1 style="font-family:Georgia,serif;">Order ${order.orderNumber} ${nextStatus}</h1>
      <p style="color:#b8aea0;">Tracking number: <strong>${trackingNumber}</strong></p>
      <p><a href="${trackingUrl}" style="color:#e09f5a;">Track package</a></p>
    </div>`,
  });

  return NextResponse.json({
    ok: true,
    status: nextStatus,
    trackingNumber,
    trackingUrl,
  });
}
