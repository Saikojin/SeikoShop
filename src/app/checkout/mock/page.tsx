"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, ShieldAlert, XCircle } from "lucide-react";
import { useCart } from "@/components/CartContext";

function MockPaymentSimulatorInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { clearCart } = useCart();

  const rail = (params.get("rail") === "paypal" ? "paypal" : "stripe") as
    | "stripe"
    | "paypal";
  const orderNumber = params.get("orderNumber") || "";
  const paymentId = params.get("paymentId") || "";
  const token = params.get("token") || "";

  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string | null>(null);

  const triggerWebhook = async (
    eventType: "payment.succeeded" | "payment.failed",
    navigateAfter: boolean
  ) => {
    setBusy(true);
    setLog(null);
    try {
      const res = await fetch("/api/webhooks/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: rail,
          eventType,
          orderNumber,
          paymentExternalId: paymentId,
          trackingToken: token,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLog(`Webhook failed: ${data.error || "Unknown error"}`);
        setBusy(false);
        return;
      }

      if (eventType === "payment.succeeded") {
        clearCart();
        if (navigateAfter) {
          router.push(
            `/orders/${encodeURIComponent(orderNumber)}?token=${encodeURIComponent(
              token
            )}`
          );
          return;
        }
        setLog(
          data.idempotentSkip
            ? `Idempotent guard worked: duplicate webhook skipped cleanly (POD ID remains ${data.podExternalId}).`
            : `Payment approved and submitted to mock Printful (${data.podExternalId}). Click "Approve" again to test duplicate-webhook idempotency or open your order tracker.`
        );
      } else {
        setLog("Simulated payment failure recorded on order.");
      }
    } catch {
      setLog("Network error delivering mock webhook.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <div className="art-frame rounded-xl p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-ember-500/35 bg-ember-500/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-ember-400">
          <ShieldAlert className="h-3.5 w-3.5" />
          Simulated {rail.toUpperCase()} Gateway
        </div>

        <h1 className="mt-5 font-serif text-3xl text-ivory-50">
          Authorize Mock {rail === "stripe" ? "Stripe" : "PayPal"} Payment
        </h1>
        <p className="mt-2 text-sm text-ivory-300">
          No card or PayPal account is charged. Trigger a simulated webhook below
          to test transactional fulfillment, mock Printful order creation, and
          confirmation emails.
        </p>

        <dl className="mt-6 space-y-2 rounded-lg border border-white/[0.08] bg-obsidian-950 p-4 font-mono text-xs">
          <div className="flex justify-between">
            <dt className="text-ivory-400">Order number</dt>
            <dd className="text-ivory-100">{orderNumber}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ivory-400">Mock session</dt>
            <dd className="text-ivory-100">{paymentId}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ivory-400">Rail</dt>
            <dd className="uppercase text-ember-400">{rail}</dd>
          </div>
        </dl>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            disabled={busy || !orderNumber}
            onClick={() => triggerWebhook("payment.succeeded", true)}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-ember-500 px-4 py-3 text-sm font-medium text-obsidian-950 transition-transform duration-150 ease-out hover:bg-ember-400 active:scale-[0.99] disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            Approve Test Payment &amp; View Order Tracker
          </button>

          <button
            type="button"
            disabled={busy || !orderNumber}
            onClick={() => triggerWebhook("payment.succeeded", false)}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-white/[0.12] bg-obsidian-850 px-4 py-2.5 text-xs text-ivory-200 hover:border-white/[0.22] disabled:opacity-50"
          >
            Fire Payment Webhook Without Redirect (Test Idempotency)
          </button>

          <button
            type="button"
            disabled={busy || !orderNumber}
            onClick={() => triggerWebhook("payment.failed", false)}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300 hover:bg-red-500/20 disabled:opacity-50"
          >
            <XCircle className="h-3.5 w-3.5" />
            Simulate Payment Declined
          </button>
        </div>

        {log && (
          <div className="mt-5 rounded-lg border border-white/[0.1] bg-obsidian-950 p-3.5 text-xs text-ivory-200">
            {log}
            {orderNumber && token && (
              <div className="mt-2">
                <Link
                  href={`/orders/${encodeURIComponent(
                    orderNumber
                  )}?token=${encodeURIComponent(token)}`}
                  className="text-ember-400 underline underline-offset-4"
                >
                  Open Guest Order Tracker
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function MockCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-16 text-sm text-ivory-400">
          Loading payment simulator...
        </div>
      }
    >
      <MockPaymentSimulatorInner />
    </Suspense>
  );
}
