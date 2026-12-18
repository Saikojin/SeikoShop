"use client";

import Link from "next/link";
import { X, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "./CartContext";

function formatMoney(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export function CartDrawer() {
  const {
    items,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeItem,
    subtotalCents,
  } = useCart();

  if (!drawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        className="fixed inset-0"
        onClick={() => setDrawerOpen(false)}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-[100dvh] w-full max-w-md flex-col border-l border-white/[0.09] bg-obsidian-900 shadow-elevated">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-ember-400" />
            <h2 className="font-serif text-xl tracking-tight text-ivory-50">
              Collector Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-md p-2 text-ivory-300 transition-colors duration-150 hover:bg-white/[0.06] hover:text-ivory-50"
            aria-label="Close bag"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-y-contain px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-serif text-2xl text-ivory-200">
                Your bag is empty
              </p>
              <p className="mt-2 max-w-xs text-sm text-ivory-400">
                Select a sticker or archival art print from any piece in the
                gallery to begin an order.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={`${item.artworkId}:${item.productTemplateId}`}
                  className="flex gap-4 rounded-lg border border-white/[0.08] bg-obsidian-850 p-3.5"
                >
                  <img
                    src={item.previewUrl}
                    alt={item.artworkTitle}
                    className="h-20 w-20 rounded border border-white/[0.08] object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/art/${item.artworkSlug}`}
                          onClick={() => setDrawerOpen(false)}
                          className="font-serif text-base text-ivory-50 hover:text-ember-400"
                        >
                          {item.artworkTitle}
                        </Link>
                        <p className="text-xs text-ivory-400">
                          {item.productLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          removeItem(item.artworkId, item.productTemplateId)
                        }
                        className="p-1 text-ivory-400 hover:text-red-400"
                        aria-label={`Remove ${item.artworkTitle}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center rounded border border-white/[0.1] bg-obsidian-950">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.artworkId,
                              item.productTemplateId,
                              item.quantity - 1
                            )
                          }
                          className="px-2.5 py-1 text-xs text-ivory-200 hover:text-ivory-50"
                        >
                          -
                        </button>
                        <span className="px-2 font-mono text-xs tabular-nums text-ivory-100">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.artworkId,
                              item.productTemplateId,
                              item.quantity + 1
                            )
                          }
                          className="px-2.5 py-1 text-xs text-ivory-200 hover:text-ivory-50"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-mono text-sm tabular-nums text-ember-400">
                        {formatMoney(item.unitPriceCents * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-white/[0.08] bg-obsidian-950/90 px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ivory-300">Subtotal</span>
              <span className="font-mono text-base font-medium tabular-nums text-ivory-50">
                {formatMoney(subtotalCents)}
              </span>
            </div>
            <p className="mt-1 text-xs text-ivory-400">
              US Printful shipping and tax calculated at checkout (Mock mode active).
            </p>
            <Link
              href="/checkout"
              onClick={() => setDrawerOpen(false)}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-ember-500 px-4 py-3 text-sm font-medium text-obsidian-950 transition-transform duration-150 ease-out hover:bg-ember-400 active:scale-[0.99]"
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
