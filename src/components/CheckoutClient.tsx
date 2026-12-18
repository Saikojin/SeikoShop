"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, CreditCard, Lock, Truck } from "lucide-react";
import { useCart } from "./CartContext";

type ShippingRate = {
  id: string;
  label: string;
  estimatedDays: string;
  costCents: number;
};

const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA",
  "KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT",
  "VA","WA","WV","WI","WY","DC",
];

function formatMoney(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export function CheckoutClient() {
  const router = useRouter();
  const { items, subtotalCents, totalItems } = useCart();

  const [email, setEmail] = useState("collector@example.com");
  const [fullName, setFullName] = useState("Alex Rivera");
  const [line1, setLine1] = useState("742 Evergreen Terrace");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("Portland");
  const [stateCode, setStateCode] = useState("OR");
  const [postalCode, setPostalCode] = useState("97205");

  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [selectedRateId, setSelectedRateId] = useState("us-standard");
  const [submittingRail, setSubmittingRail] = useState<"stripe" | "paypal" | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (totalItems === 0) return;
    let active = true;
    fetch("/api/shipping/rates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemCount: totalItems,
        address: {
          fullName: fullName || "Guest",
          line1: line1 || "123 Main St",
          city: city || "Seattle",
          state: stateCode || "WA",
          postalCode: postalCode || "98101",
          country: "US",
        },
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!active || !Array.isArray(data.rates)) return;
        setRates(data.rates);
        if (data.rates[0] && !selectedRateId) {
          setSelectedRateId(data.rates[0].id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [totalItems, stateCode, postalCode, fullName, line1, city, selectedRateId]);

  const selectedRate = rates.find((r) => r.id === selectedRateId) ?? rates[0];
  const shippingCents = selectedRate?.costCents ?? 499;
  const noTaxStates = new Set(["DE", "MT", "NH", "OR"]);
  const taxCents = noTaxStates.has(stateCode)
    ? 0
    : Math.round(subtotalCents * 0.0825);
  const totalCents = subtotalCents + shippingCents + taxCents;

  const submitOrder = async (rail: "stripe" | "paypal") => {
    setError(null);
    setSubmittingRail(rail);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestEmail: email,
          paymentRail: rail,
          shippingRateId: selectedRate?.id || "us-standard",
          shippingAddress: {
            fullName,
            line1,
            line2: line2 || undefined,
            city,
            state: stateCode,
            postalCode,
            country: "US",
          },
          items: items.map((i) => ({
            artworkId: i.artworkId,
            productTemplateId: i.productTemplateId,
            quantity: i.quantity,
            matchedThemeSlug: i.matchedThemeSlug,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start checkout.");
        setSubmittingRail(null);
        return;
      }
      router.push(data.redirectUrl);
    } catch {
      setError("Network error starting checkout.");
      setSubmittingRail(null);
    }
  };

  if (items.length === 0) {
    return (
      <div className="art-frame mx-auto max-w-xl rounded-xl p-10 text-center">
        <h1 className="font-serif text-3xl text-ivory-50">Your bag is empty</h1>
        <p className="mt-3 text-sm text-ivory-400">
          Add stickers or art prints from the showcase to test guest checkout.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-md bg-ember-500 px-5 py-2.5 text-sm font-medium text-obsidian-950 hover:bg-ember-400"
        >
          Browse Gallery
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-ember-500/35 bg-ember-500/10 p-4 text-xs text-ivory-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-ember-400" />
          <div>
            <p className="font-medium text-ember-400">
              Mock Payment &amp; Fulfillment Mode Active
            </p>
            <p className="mt-1 text-ivory-300">
              Both Stripe and PayPal route to a local simulator. Zero real
              charges are made and zero real Printful orders are placed until
              you switch to live keys in Phase 6.
            </p>
          </div>
        </div>

        <div className="art-frame rounded-xl p-6 sm:p-8">
          <h1 className="font-serif text-3xl tracking-tight text-ivory-50">
            Guest US Shipping Details
          </h1>
          <p className="mt-1 text-xs text-ivory-400">
            No account needed. You will receive a private order tracking link.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="text-xs text-ivory-300">Email for receipt &amp; tracking</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="mt-1.5 w-full rounded-md border border-white/[0.12] bg-obsidian-950 px-3.5 py-2.5 text-base text-ivory-50 outline-none focus:border-ember-400"
              />
            </label>

            <label className="sm:col-span-2">
              <span className="text-xs text-ivory-300">Full name</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="mt-1.5 w-full rounded-md border border-white/[0.12] bg-obsidian-950 px-3.5 py-2.5 text-base text-ivory-50 outline-none focus:border-ember-400"
              />
            </label>

            <label className="sm:col-span-2">
              <span className="text-xs text-ivory-300">Street address</span>
              <input
                type="text"
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                required
                className="mt-1.5 w-full rounded-md border border-white/[0.12] bg-obsidian-950 px-3.5 py-2.5 text-base text-ivory-50 outline-none focus:border-ember-400"
              />
            </label>

            <label className="sm:col-span-2">
              <span className="text-xs text-ivory-300">Apt / Suite (optional)</span>
              <input
                type="text"
                value={line2}
                onChange={(e) => setLine2(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-white/[0.12] bg-obsidian-950 px-3.5 py-2.5 text-base text-ivory-50 outline-none focus:border-ember-400"
              />
            </label>

            <label>
              <span className="text-xs text-ivory-300">City</span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                className="mt-1.5 w-full rounded-md border border-white/[0.12] bg-obsidian-950 px-3.5 py-2.5 text-base text-ivory-50 outline-none focus:border-ember-400"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label>
                <span className="text-xs text-ivory-300">State (US)</span>
                <select
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-white/[0.12] bg-obsidian-950 px-3 py-2.5 text-base text-ivory-50 outline-none focus:border-ember-400"
                >
                  {US_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span className="text-xs text-ivory-300">ZIP code</span>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  required
                  className="mt-1.5 w-full rounded-md border border-white/[0.12] bg-obsidian-950 px-3 py-2.5 text-base text-ivory-50 outline-none focus:border-ember-400"
                />
              </label>
            </div>
          </div>

          <div className="mt-7 border-t border-white/[0.08] pt-6">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ivory-400">
              <Truck className="h-3.5 w-3.5 text-ember-400" />
              US Shipping Method
            </div>
            <div className="mt-3 space-y-2.5">
              {rates.map((rate) => {
                const active = rate.id === (selectedRate?.id ?? "us-standard");
                return (
                  <button
                    key={rate.id}
                    type="button"
                    onClick={() => setSelectedRateId(rate.id)}
                    className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-sm transition-colors duration-150 ${
                      active
                        ? "border-ember-400/70 bg-ember-500/10 text-ivory-50"
                        : "border-white/[0.08] bg-obsidian-950 text-ivory-300 hover:border-white/[0.18]"
                    }`}
                  >
                    <div>
                      <div className="font-medium">{rate.label}</div>
                      <div className="text-xs text-ivory-400">
                        {rate.estimatedDays}
                      </div>
                    </div>
                    <span className="font-mono tabular-nums text-ivory-100">
                      {formatMoney(rate.costCents)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-md border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
              {error}
            </p>
          )}
        </div>
      </div>

      {/* Right: Summary & Dual Payment Rails */}
      <div className="lg:col-span-5">
        <div className="art-frame sticky top-24 rounded-xl p-6">
          <h2 className="font-serif text-2xl text-ivory-50">Order Summary</h2>

          <ul className="mt-4 divide-y divide-white/[0.06]">
            {items.map((item) => (
              <li
                key={`${item.artworkId}:${item.productTemplateId}`}
                className="flex items-center justify-between gap-3 py-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.previewUrl}
                    alt={item.artworkTitle}
                    className="h-12 w-12 rounded border border-white/[0.08] object-cover"
                  />
                  <div>
                    <p className="font-medium text-ivory-100">
                      {item.artworkTitle}
                    </p>
                    <p className="text-xs text-ivory-400">
                      {item.productLabel} x {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs tabular-nums text-ivory-200">
                  {formatMoney(item.unitPriceCents * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-white/[0.08] pt-4 text-sm">
            <div className="flex justify-between text-ivory-300">
              <dt>Subtotal</dt>
              <dd className="font-mono tabular-nums">
                {formatMoney(subtotalCents)}
              </dd>
            </div>
            <div className="flex justify-between text-ivory-300">
              <dt>US Shipping</dt>
              <dd className="font-mono tabular-nums">
                {formatMoney(shippingCents)}
              </dd>
            </div>
            <div className="flex justify-between text-ivory-300">
              <dt>Estimated US Tax ({stateCode})</dt>
              <dd className="font-mono tabular-nums">{formatMoney(taxCents)}</dd>
            </div>
            <div className="flex justify-between border-t border-white/[0.08] pt-3 text-base font-medium text-ivory-50">
              <dt>Total</dt>
              <dd className="font-mono tabular-nums text-ember-400">
                {formatMoney(totalCents)}
              </dd>
            </div>
          </dl>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={submittingRail !== null}
              onClick={() => submitOrder("stripe")}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-ivory-50 px-4 py-3 text-sm font-medium text-obsidian-950 transition-transform duration-150 ease-out hover:bg-ivory-200 active:scale-[0.99] disabled:opacity-50"
            >
              <CreditCard className="h-4 w-4" />
              {submittingRail === "stripe"
                ? "Opening Stripe Simulator..."
                : "Pay with Stripe (Mock)"}
            </button>

            <button
              type="button"
              disabled={submittingRail !== null}
              onClick={() => submitOrder("paypal")}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-ember-400/50 bg-ember-500/15 px-4 py-3 text-sm font-medium text-ember-400 transition-transform duration-150 ease-out hover:bg-ember-500/25 active:scale-[0.99] disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              {submittingRail === "paypal"
                ? "Opening PayPal Simulator..."
                : "Pay with PayPal (Mock)"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
