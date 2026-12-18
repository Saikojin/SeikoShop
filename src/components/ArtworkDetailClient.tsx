"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, ShieldCheck, ShoppingBag } from "lucide-react";
import { useCart } from "./CartContext";

type ProductOption = {
  artworkProductId: string;
  productTemplateId: string;
  slug: string;
  label: string;
  category: string;
  dimensionsLabel: string;
  priceCents: number;
  providerVariantId: string;
};

type ExternalListing = {
  id: string;
  marketplace: string;
  label: string;
  externalUrl: string;
};

type Props = {
  artwork: {
    id: string;
    slug: string;
    title: string;
    description: string;
    previewUrl: string;
    widthPx: number;
    heightPx: number;
    themes: Array<{ id: string; slug: string; name: string; accentHex: string }>;
    products: ProductOption[];
    externalListings: ExternalListing[];
  };
  activeThemeSlug: string;
};

function formatMoney(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export function ArtworkDetailClient({ artwork, activeThemeSlug }: Props) {
  const { addItem } = useCart();
  const [selectedProductId, setSelectedProductId] = useState<string>(
    artwork.products[0]?.productTemplateId ?? ""
  );
  const [addedFeedback, setAddedFeedback] = useState(false);

  const selectedProduct = artwork.products.find(
    (p) => p.productTemplateId === selectedProductId
  );

  useEffect(() => {
    void fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "artwork_view",
        artworkId: artwork.id,
        themeSlug: activeThemeSlug,
      }),
    }).catch(() => {});
  }, [artwork.id, activeThemeSlug]);

  const handleAddToCart = () => {
    if (!selectedProduct) return;
    addItem({
      artworkId: artwork.id,
      artworkSlug: artwork.slug,
      artworkTitle: artwork.title,
      previewUrl: artwork.previewUrl,
      productTemplateId: selectedProduct.productTemplateId,
      productLabel: selectedProduct.label,
      unitPriceCents: selectedProduct.priceCents,
      matchedThemeSlug: activeThemeSlug,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1600);

    void fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "add_to_cart",
        artworkId: artwork.id,
        themeSlug: activeThemeSlug,
        metadata: { productLabel: selectedProduct.label },
      }),
    }).catch(() => {});
  };

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      {/* Left: Framed Preview */}
      <div className="lg:col-span-7">
        <div className="art-frame overflow-hidden rounded-xl p-5">
          <div className="relative aspect-square overflow-hidden rounded-lg bg-obsidian-950">
            <img
              src={artwork.previewUrl}
              alt={artwork.title}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-ivory-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-ember-400" />
              Watermarked web preview. Purchased prints ship clean from archival
              master.
            </span>
            <span className="font-mono text-[11px] tabular-nums">
              {artwork.widthPx} x {artwork.heightPx} px
            </span>
          </div>
        </div>
      </div>

      {/* Right: Format selector + Hybrid external marketplaces */}
      <div className="lg:col-span-5">
        <div className="flex flex-wrap gap-2">
          {artwork.themes.map((t) => (
            <Link
              key={t.id}
              href={`/themes/${t.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-obsidian-850 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-ivory-200 hover:border-white/[0.2]"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: t.accentHex }}
              />
              {t.name}
            </Link>
          ))}
        </div>

        <h1 className="mt-5 font-serif text-4xl font-medium tracking-tight text-ivory-50 sm:text-5xl">
          {artwork.title}
        </h1>

        <p className="mt-4 text-sm leading-relaxed text-ivory-300">
          {artwork.description ||
            "Produced on demand from the full-resolution master archive with museum matte stock and weather-resistant vinyl inks."}
        </p>

        {/* Direct Printful Options */}
        <div className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-400">
              Direct Studio Editions (Printful US)
            </h2>
            {selectedProduct && (
              <span className="font-mono text-lg font-medium tabular-nums text-ember-400">
                {formatMoney(selectedProduct.priceCents)}
              </span>
            )}
          </div>

          {artwork.products.length === 0 ? (
            <p className="mt-3 rounded-lg border border-white/[0.08] bg-obsidian-900 p-4 text-xs text-ivory-400">
              No direct print formats enabled for this artwork.
            </p>
          ) : (
            <>
              <div className="mt-3 grid gap-2.5">
                {artwork.products.map((product) => {
                  const active =
                    product.productTemplateId === selectedProductId;
                  return (
                    <button
                      key={product.productTemplateId}
                      type="button"
                      onClick={() => setSelectedProductId(product.productTemplateId)}
                      className={`flex items-center justify-between rounded-lg border px-4 py-3.5 text-left transition-colors duration-150 ${
                        active
                          ? "border-ember-400/70 bg-ember-500/10 text-ivory-50"
                          : "border-white/[0.08] bg-obsidian-900 text-ivory-200 hover:border-white/[0.18]"
                      }`}
                    >
                      <div>
                        <div className="text-sm font-medium">{product.label}</div>
                        <div className="mt-0.5 text-xs text-ivory-400">
                          {product.dimensionsLabel}
                        </div>
                      </div>
                      <span className="font-mono text-sm tabular-nums text-ivory-100">
                        {formatMoney(product.priceCents)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!selectedProduct}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-ember-500 px-5 py-3.5 text-sm font-medium text-obsidian-950 transition-transform duration-150 ease-out hover:bg-ember-400 active:scale-[0.99] disabled:opacity-40"
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" />
                    Added to Collector Bag
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    Add to Bag ·{" "}
                    {selectedProduct ? formatMoney(selectedProduct.priceCents) : ""}
                  </>
                )}
              </button>

              <p className="mt-2.5 text-center text-[11px] text-ivory-400">
                Guest checkout supports Stripe and PayPal (running in Mock Test Mode).
              </p>
            </>
          )}
        </div>

        {/* Hybrid External Marketplaces */}
        {artwork.externalListings.length > 0 && (
          <div className="mt-9 border-t border-white/[0.08] pt-7">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-400">
              Also Available on Partner Marketplaces
            </h2>
            <div className="mt-3 space-y-2.5">
              {artwork.externalListings.map((listing) => (
                <a
                  key={listing.id}
                  href={`/out/${listing.id}?theme=${encodeURIComponent(
                    activeThemeSlug
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-obsidian-900 px-4 py-3 text-sm text-ivory-200 transition-colors duration-150 hover:border-white/[0.2] hover:text-ivory-50"
                >
                  <div>
                    <span className="font-medium">{listing.label}</span>
                    <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ivory-400">
                      {listing.marketplace}
                    </span>
                  </div>
                  <ExternalLink className="h-4 w-4 text-ivory-400" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
