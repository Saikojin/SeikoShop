import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import {
  artworks,
  analyticsEvents,
  orderItems,
  orders,
  productTemplates,
} from "@/db/schema";
import {
  getPodProvider,
  sendEmailMessage,
  verifyMockWebhookSignature,
} from "@/lib/providers";

const webhookSchema = z.object({
  provider: z.enum(["stripe", "paypal"]),
  eventType: z.enum(["payment.succeeded", "payment.failed"]),
  orderNumber: z.string().min(1),
  paymentExternalId: z.string().min(1),
  trackingToken: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-mock-signature");

  // Allow signed webhooks OR local mock UI calls when PAYMENTS_MODE is mock
  const isMockMode = (process.env.PAYMENTS_MODE || "mock") === "mock";
  const signatureValid = verifyMockWebhookSignature(rawBody, signature);
  if (!isMockMode && !signatureValid) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  if (signature && !signatureValid) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const parsed = webhookSchema.safeParse(JSON.parse(rawBody || "{}"));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid webhook payload." },
      { status: 400 }
    );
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

  if (parsed.data.eventType === "payment.failed") {
    if (order.status === "payment_pending") {
      await db
        .update(orders)
        .set({ status: "failed", updatedAt: new Date() })
        .where(eq(orders.id, order.id));
    }
    return NextResponse.json({ ok: true, status: "failed" });
  }

  // Transactional idempotency guard: only transition from payment_pending -> paid once
  const claimed = await db
    .update(orders)
    .set({ status: "paid", updatedAt: new Date() })
    .where(
      and(eq(orders.id, order.id), eq(orders.status, "payment_pending"))
    )
    .returning();

  if (claimed.length === 0) {
    return NextResponse.json({
      ok: true,
      idempotentSkip: true,
      status: order.status,
      podExternalId: order.podExternalId,
    });
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  const [artRows, tplRows] = await Promise.all([
    db
      .select()
      .from(artworks)
      .where(inArray(artworks.id, items.map((i) => i.artworkId))),
    db
      .select()
      .from(productTemplates)
      .where(inArray(productTemplates.id, items.map((i) => i.productTemplateId))),
  ]);

  const artById = new Map(artRows.map((a) => [a.id, a]));
  const tplById = new Map(tplRows.map((t) => [t.id, t]));

  const pod = getPodProvider();
  const submission = await pod.submitOrder({
    orderNumber: order.orderNumber,
    address: order.shippingAddress,
    items: items.map((i) => ({
      providerVariantId: tplById.get(i.productTemplateId)?.providerVariantId ?? "0",
      quantity: i.quantity,
      masterStorageKey: artById.get(i.artworkId)?.masterStorageKey ?? "",
      artworkTitle: i.artworkTitle,
    })),
  });

  await db
    .update(orders)
    .set({
      status: "pod_submitted",
      podExternalId: submission.externalOrderId,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, order.id));

  for (const item of items) {
    await db.insert(analyticsEvents).values({
      eventType: "order_complete",
      artworkId: item.artworkId,
      themeSlug: item.matchedThemeSlug ?? "unthemed",
      sessionHash: `order-${order.orderNumber}`,
      metadata: {
        orderNumber: order.orderNumber,
        quantity: item.quantity,
        revenueCents: item.quantity * item.unitPriceCents,
      },
    });
  }

  const trackingLink = parsed.data.trackingToken
    ? `/orders/${order.orderNumber}?token=${encodeURIComponent(
        parsed.data.trackingToken
      )}`
    : `/orders/${order.orderNumber}`;

  const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
  const itemLines = items
    .map(
      (i) =>
        `- ${i.quantity}x ${i.artworkTitle} (${i.productLabel}) — ${money(
          i.unitPriceCents * i.quantity
        )}`
    )
    .join("\n");

  await sendEmailMessage(db, {
    toEmail: order.guestEmail,
    subject: `SeikoShop Order Confirmed: ${order.orderNumber} (Test Mode)`,
    category: "order_confirmation",
    textBody: [
      `Thank you for your SeikoShop order ${order.orderNumber}.`,
      `Payment method: ${order.paymentProvider.toUpperCase()} (Mock test mode, no charge made)`,
      `Fulfillment ID: ${submission.externalOrderId}`,
      ``,
      `Items:`,
      itemLines,
      ``,
      `Total: ${money(order.totalCents)}`,
      `Track your order: ${trackingLink}`,
    ].join("\n"),
    htmlBody: `<div style="background:#08080a;color:#faf7f2;font-family:system-ui,sans-serif;padding:24px;">
      <h1 style="font-family:Georgia,serif;">Order Confirmed: ${order.orderNumber}</h1>
      <p style="color:#b8aea0;">Payment rail: ${order.paymentProvider.toUpperCase()} (Mock mode, no real charge). Printful reference: <strong>${submission.externalOrderId}</strong>.</p>
      <p>Total: <strong style="color:#e09f5a;">${money(order.totalCents)}</strong></p>
      <p><a href="${trackingLink}" style="color:#e09f5a;">Open guest order tracker</a></p>
    </div>`,
  });

  return NextResponse.json({
    ok: true,
    idempotentSkip: false,
    status: "pod_submitted",
    podExternalId: submission.externalOrderId,
  });
}
