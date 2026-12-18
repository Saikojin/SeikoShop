import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import { orderItems, orders } from "@/db/schema";
import { getAdminSession, hashToken } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const token = req.nextUrl.searchParams.get("token");
  const adminSession = await getAdminSession();

  const db = await getDb();
  await ensureSeeded(db);

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const tokenValid = token ? hashToken(token) === order.trackingTokenHash : false;
  if (!tokenValid && !adminSession) {
    return NextResponse.json(
      { error: "Valid tracking token required." },
      { status: 403 }
    );
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  return NextResponse.json({
    order: {
      orderNumber: order.orderNumber,
      status: order.status,
      paymentProvider: order.paymentProvider,
      podProvider: order.podProvider,
      podExternalId: order.podExternalId,
      shippingMethodLabel: order.shippingMethodLabel,
      shippingAddress: {
        city: order.shippingAddress.city,
        state: order.shippingAddress.state,
        country: order.shippingAddress.country,
      },
      subtotalCents: order.subtotalCents,
      shippingCents: order.shippingCents,
      taxCents: order.taxCents,
      totalCents: order.totalCents,
      trackingNumber: order.trackingNumber,
      trackingUrl: order.trackingUrl,
      isMockOrder: order.isMockOrder,
      createdAt: order.createdAt,
    },
    items,
  });
}
