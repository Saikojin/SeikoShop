import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import {
  artworks,
  artworkProducts,
  analyticsEvents,
  orderItems,
  orders,
  productTemplates,
} from "@/db/schema";
import { generateTrackingToken } from "@/lib/auth";
import {
  calculateEstimatedUsTaxCents,
  getPaymentProvider,
  getPodProvider,
} from "@/lib/providers";

const checkoutSchema = z.object({
  guestEmail: z.string().email(),
  paymentRail: z.enum(["stripe", "paypal"]),
  shippingRateId: z.string().min(1),
  shippingAddress: z.object({
    fullName: z.string().min(2).max(120),
    line1: z.string().min(3).max(160),
    line2: z.string().max(160).optional(),
    city: z.string().min(2).max(80),
    state: z.string().length(2),
    postalCode: z.string().min(5).max(10),
    country: z.literal("US"),
  }),
  items: z
    .array(
      z.object({
        artworkId: z.string().uuid(),
        productTemplateId: z.string().uuid(),
        quantity: z.number().int().min(1).max(25),
        matchedThemeSlug: z.string().max(80).optional(),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid checkout form data.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = await getDb();
  await ensureSeeded(db);

  const artworkIds = Array.from(new Set(parsed.data.items.map((i) => i.artworkId)));
  const templateIds = Array.from(
    new Set(parsed.data.items.map((i) => i.productTemplateId))
  );

  const [artRows, tplRows, artProdRows] = await Promise.all([
    db
      .select()
      .from(artworks)
      .where(and(inArray(artworks.id, artworkIds), eq(artworks.status, "published"))),
    db
      .select()
      .from(productTemplates)
      .where(
        and(
          inArray(productTemplates.id, templateIds),
          eq(productTemplates.isActive, true)
        )
      ),
    db
      .select()
      .from(artworkProducts)
      .where(inArray(artworkProducts.artworkId, artworkIds)),
  ]);

  const artById = new Map(artRows.map((a) => [a.id, a]));
  const tplById = new Map(tplRows.map((t) => [t.id, t]));
  const artProdByKey = new Map(
    artProdRows.map((ap) => [`${ap.artworkId}:${ap.productTemplateId}`, ap])
  );

  let subtotalCents = 0;
  let totalItemCount = 0;
  const resolvedItems: Array<{
    artworkId: string;
    productTemplateId: string;
    artworkTitle: string;
    productLabel: string;
    quantity: number;
    unitPriceCents: number;
    matchedThemeSlug: string;
  }> = [];

  for (const item of parsed.data.items) {
    const art = artById.get(item.artworkId);
    const tpl = tplById.get(item.productTemplateId);
    const link = artProdByKey.get(`${item.artworkId}:${item.productTemplateId}`);

    if (!art || !tpl || !link || !link.isEnabled) {
      return NextResponse.json(
        { error: "One or more selected cart items are no longer available." },
        { status: 400 }
      );
    }

    const unitPriceCents = link.priceOverrideCents ?? tpl.retailPriceCents;
    subtotalCents += unitPriceCents * item.quantity;
    totalItemCount += item.quantity;

    resolvedItems.push({
      artworkId: art.id,
      productTemplateId: tpl.id,
      artworkTitle: art.title,
      productLabel: tpl.label,
      quantity: item.quantity,
      unitPriceCents,
      matchedThemeSlug: item.matchedThemeSlug || "unthemed",
    });
  }

  const pod = getPodProvider();
  const rates = await pod.getUsShippingRates({
    itemCount: totalItemCount,
    address: parsed.data.shippingAddress,
  });
  const selectedRate =
    rates.find((r) => r.id === parsed.data.shippingRateId) ?? rates[0];

  const taxCents = calculateEstimatedUsTaxCents(
    subtotalCents,
    parsed.data.shippingAddress.state
  );
  const totalCents = subtotalCents + selectedRate.costCents + taxCents;

  const orderNumber = `SK-${Date.now().toString().slice(-6)}-${crypto
    .randomBytes(2)
    .toString("hex")
    .toUpperCase()}`;
  const tracking = generateTrackingToken();

  const paymentProvider = getPaymentProvider(parsed.data.paymentRail);

  const [createdOrder] = await db
    .insert(orders)
    .values({
      orderNumber,
      guestEmail: parsed.data.guestEmail.trim().toLowerCase(),
      trackingTokenHash: tracking.hash,
      shippingAddress: parsed.data.shippingAddress,
      shippingMethodLabel: selectedRate.label,
      paymentProvider: parsed.data.paymentRail,
      podProvider: pod.name,
      status: "payment_pending",
      subtotalCents,
      shippingCents: selectedRate.costCents,
      taxCents,
      totalCents,
      isMockOrder: paymentProvider.isMock,
    })
    .returning();

  await db.insert(orderItems).values(
    resolvedItems.map((item) => ({
      orderId: createdOrder.id,
      artworkId: item.artworkId,
      productTemplateId: item.productTemplateId,
      artworkTitle: item.artworkTitle,
      productLabel: item.productLabel,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      matchedThemeSlug: item.matchedThemeSlug,
    }))
  );

  const session = await paymentProvider.createCheckoutSession({
    orderId: createdOrder.id,
    orderNumber: createdOrder.orderNumber,
    totalCents,
    guestEmail: createdOrder.guestEmail,
    trackingToken: tracking.raw,
  });

  await db
    .update(orders)
    .set({ paymentExternalId: session.externalPaymentId })
    .where(eq(orders.id, createdOrder.id));

  await db.insert(analyticsEvents).values({
    eventType: "checkout_start",
    artworkId: resolvedItems[0]?.artworkId ?? null,
    themeSlug: resolvedItems[0]?.matchedThemeSlug ?? "unthemed",
    sessionHash: `order-${orderNumber}`,
    metadata: { rail: parsed.data.paymentRail, totalCents },
  });

  return NextResponse.json(
    {
      orderNumber: createdOrder.orderNumber,
      paymentExternalId: session.externalPaymentId,
      redirectUrl: session.redirectUrl,
      trackingToken: tracking.raw,
      totals: {
        subtotalCents,
        shippingCents: selectedRate.costCents,
        taxCents,
        totalCents,
      },
      isMock: paymentProvider.isMock,
    },
    { status: 201 }
  );
}
