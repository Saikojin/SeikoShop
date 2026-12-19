"use client";

import Link from "next/link";
import { ShoppingBag, SlidersHorizontal } from "lucide-react";
import { useCart } from "./CartContext";

type Props = {
  showMockPaymentsBadge?: boolean;
};

export function SiteHeader({ showMockPaymentsBadge = false }: Props) {
  const { totalItems, setDrawerOpen } = useCart();

  return (
    <header className="site-header sticky top-0 z-40 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="group flex items-center gap-2.5">
            <img
              src="/moods/seikoshop-mark.webp"
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 rounded-lg border border-subtle object-cover shadow-sm"
            />
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-2xl font-semibold tracking-tight text-ink">
                SeikoShop
              </span>
              <span className="hidden text-xs font-semibold tracking-wide text-ink-muted sm:inline">
                Print Atelier
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-ink-secondary md:flex">
            <Link
              href="/"
              className="transition-colors duration-150 hover:text-ink"
            >
              Exhibition
            </Link>
            <Link
              href="/themes/winter"
              className="transition-colors duration-150 hover:text-ink"
            >
              Winter
            </Link>
            <Link
              href="/themes/fall"
              className="transition-colors duration-150 hover:text-ink"
            >
              Fall
            </Link>
            <Link
              href="/themes/dystopian"
              className="transition-colors duration-150 hover:text-ink"
            >
              Dystopian
            </Link>
            <Link
              href="/themes/fantasy"
              className="transition-colors duration-150 hover:text-ink"
            >
              Fantasy
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {showMockPaymentsBadge && (
            <span className="pill-accent hidden rounded-full px-3 py-1 text-xs font-semibold sm:inline-block">
              Mock Payments
            </span>
          )}

          <Link
            href="/admin"
            className="btn-secondary flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium"
          >
            <SlidersHorizontal className="h-4 w-4 text-ink-muted" />
            <span>Admin</span>
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="btn-secondary flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold"
            aria-label="Open collector bag"
          >
            <ShoppingBag className="h-4 w-4 text-accent" />
            <span>Bag</span>
            <span className="tabular-nums text-accent">{totalItems}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
