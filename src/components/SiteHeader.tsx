"use client";

import Link from "next/link";
import { ShoppingBag, SlidersHorizontal } from "lucide-react";
import { useCart } from "./CartContext";

export function SiteHeader() {
  const { totalItems, setDrawerOpen } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-obsidian-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="group flex items-baseline gap-2.5">
            <span className="font-serif text-2xl font-medium tracking-tight text-ivory-50">
              SeikoShop
            </span>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-ivory-400 sm:inline">
              Print Atelier
            </span>
          </Link>

          <nav className="hidden items-center gap-5 text-xs uppercase tracking-[0.14em] text-ivory-300 md:flex">
            <Link href="/" className="transition-colors duration-150 hover:text-ivory-50">
              Exhibition
            </Link>
            <Link
              href="/themes/winter"
              className="transition-colors duration-150 hover:text-ivory-50"
            >
              Winter
            </Link>
            <Link
              href="/themes/fall"
              className="transition-colors duration-150 hover:text-ivory-50"
            >
              Fall
            </Link>
            <Link
              href="/themes/dystopian"
              className="transition-colors duration-150 hover:text-ivory-50"
            >
              Dystopian
            </Link>
            <Link
              href="/themes/fantasy"
              className="transition-colors duration-150 hover:text-ivory-50"
            >
              Fantasy
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden rounded-full border border-ember-500/30 bg-ember-500/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ember-400 sm:inline-block">
            Mock Payments
          </span>

          <Link
            href="/admin"
            className="flex items-center gap-1.5 rounded-md border border-white/[0.09] bg-obsidian-850 px-3 py-2 text-xs text-ivory-200 transition-colors duration-150 hover:border-white/[0.18] hover:text-ivory-50"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-ivory-400" />
            <span>Studio</span>
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex items-center gap-2 rounded-md border border-white/[0.1] bg-obsidian-800 px-3 py-2 text-xs text-ivory-50 transition-colors duration-150 hover:border-ember-400/40"
            aria-label="Open collector bag"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-ember-400" />
            <span className="font-mono tabular-nums">{totalItems}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
