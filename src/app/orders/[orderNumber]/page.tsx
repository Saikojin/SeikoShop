import Link from "next/link";
import { eq } from "drizzle-orm";
import { CheckCircle2, ExternalLink, Package, Truck } from "lucide-react";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import { orderItems, orders } from "@/db/schema";
import { getAdminSession, hashToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

function formatMoney(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

const STEPS = [
  { key: "payment_pending", label: "Awaiting Payment" },
  { key: "pod_submitted", label: "Sent to Printful" },
  { key: "shipped", label: "Shipped (US)" },
  { key: "delivered", label: "Delivered" },
];

export default async function GuestOrderTrackingPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ orderNumber }, query] = await Promise.all([params, searchParams]);
  const db = await getDb();
  await ensureSeeded(db);

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);

  const adminSession = await getAdminSession();
  const tokenValid =
    order && query.token
      ? hashToken(query.token) === order.trackingTokenHash
      : false;

  if (!order || (!tokenValid && !adminSession)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="art-frame rounded-xl p-10">
          <h1 className="font-serif text-3xl text-ivory-50">
            Order link unavailable
          </h1>
          <p className="mt-3 text-sm text-ivory-400">
            Use the private tracking link from your order confirmation email to
            view status details.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-md bg-ember-500 px-4 py-2.5 text-xs font-medium text-obsidian-950"
          >
            Return to Gallery
          </Link>
        </div>
      </div>
    );
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  const statusOrder: Record<string, number> = {
    draft: 0,
    payment_pending: 0,
    paid: 1,
    pod_submitted: 1,
    shipped: 2,
    delivered: 3,
    failed: -1,
    refunded: -1,
  };
  const currentStep = statusOrder[order.status] ?? 0;

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-12 sm:px-6">
      <div className="art-frame rounded-xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ember-400">
              Guest Order Tracker {order.isMockOrder ? "· Mock Test Order" : ""}
            </p>
            <h1 className="mt-2 font-serif text-3xl text-ivory-50">
              {order.orderNumber}
            </h1>
            <p className="mt-1 text-xs text-ivory-400">
              Paid via {order.paymentProvider.toUpperCase()} · Shipping to{" "}
              {order.shippingAddress.city}, {order.shippingAddress.state} (US)
            </p>
          </div>
          <span className="rounded-full border border-white/[0.12] bg-obsidian-950 px-3 py-1 font-mono text-xs uppercase tracking-[0.14em] text-ivory-100">
            {order.status.replace(/_/g, " ")}
          </span>
        </div>

        {/* Status Timeline */}
        <div className="mt-7 grid gap-3 sm:grid-cols-4">
          {STEPS.map((step, idx) => {
            const done = currentStep >= idx;
            return (
              <div
                key={step.key}
                className={`rounded-lg border p-3.5 text-xs ${
                  done
                    ? "border-ember-400/45 bg-ember-500/10 text-ivory-50"
                    : "border-white/[0.07] bg-obsidian-950 text-ivory-400"
                }`}
              >
                <div className="flex items-center gap-2">
                  {idx === 2 ? (
                    <Truck className="h-3.5 w-3.5 text-ember-400" />
                  ) : idx === 1 ? (
                    <Package className="h-3.5 w-3.5 text-ember-400" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 text-ember-400" />
                  )}
                  <span className="font-medium">{step.label}</span>
                </div>
              </div>
            );
          })}
        </div>

        {order.podExternalId && (
          <div className="mt-6 rounded-lg border border-white/[0.08] bg-obsidian-950 p-4 text-xs text-ivory-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Printful Fulfillment ID:{" "}
                <strong className="font-mono text-ivory-100">
                  {order.podExternalId}
                </strong>
              </span>
              {order.trackingNumber && order.trackingUrl && (
                <a
                  href={order.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-ember-400 underline underline-offset-4"
                >
                  Track {order.trackingNumber}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        )}

        <div className="mt-7">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-ivory-400">
            Items Ordered
          </h2>
          <ul className="mt-3 divide-y divide-white/[0.06] border-t border-white/[0.06]">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between py-3 text-sm"
              >
                <div>
                  <p className="text-ivory-100">{item.artworkTitle}</p>
                  <p className="text-xs text-ivory-400">
                    {item.productLabel} x {item.quantity}
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-ivory-200">
                  {formatMoney(item.unitPriceCents * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-1.5 border-t border-white/[0.08] pt-4 text-sm">
            <div className="flex justify-between text-ivory-400">
              <dt>Subtotal</dt>
              <dd className="font-mono tabular-nums">
                {formatMoney(order.subtotalCents)}
              </dd>
            </div>
            <div className="flex justify-between text-ivory-400">
              <dt>{order.shippingMethodLabel}</dt>
              <dd className="font-mono tabular-nums">
                {formatMoney(order.shippingCents)}
              </dd>
            </div>
            <div className="flex justify-between text-ivory-400">
              <dt>US Sales Tax</dt>
              <dd className="font-mono tabular-nums">
                {formatMoney(order.taxCents)}
              </dd>
            </div>
            <div className="flex justify-between pt-2 text-base font-medium text-ivory-50">
              <dt>Total</dt>
              <dd className="font-mono tabular-nums text-ember-400">
                {formatMoney(order.totalCents)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-white/[0.08] pt-5 text-xs">
          <Link href="/" className="text-ivory-300 hover:text-ivory-50">
            Continue exploring SeikoShop
          </Link>
          <Link href="/admin" className="text-ember-400 hover:underline">
            Simulate Printful shipment in Studio
          </Link>
        </div>
      </div>
    </div>
  );
}
