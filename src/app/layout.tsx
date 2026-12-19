import type { Metadata } from "next";
import type React from "react";
import Link from "next/link";
import { Fraunces, Nunito, DM_Mono } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartContext";
import { SiteHeader } from "@/components/SiteHeader";
import { CartDrawer } from "@/components/CartDrawer";
import { getStorefrontSettings } from "@/lib/settings";
import { getStorefrontData } from "@/lib/queries";
import { buildMoodCssVars, resolveMoodDefinition } from "@/lib/moods";

export const dynamic = "force-dynamic";

const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["SOFT"],
  variable: "--font-display",
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-sans",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "SeikoShop | Curated Art Prints & Matte Stickers",
  description:
    "Curated archival art prints and matte vinyl stickers rotating dynamically by season and theme.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getStorefrontSettings();
  const effectiveDate = settings.asOfDateOverride
    ? new Date(`${settings.asOfDateOverride}T12:00:00Z`)
    : new Date();

  const { resolution } = await getStorefrontData(
    effectiveDate,
    settings.pinThemeSlug || undefined
  );
  const activeThemeSlug =
    settings.pinThemeSlug || resolution.primaryTheme?.theme.slug || "unthemed";
  const activeMood = resolveMoodDefinition(settings.mood, activeThemeSlug);
  const moodCssVars = buildMoodCssVars(activeMood, "/moods");

  return (
    <html
      lang="en"
      data-mood={activeMood.id}
      data-color-scheme={activeMood.isDark ? "dark" : "light"}
      className={`${fraunces.variable} ${nunito.variable} ${dmMono.variable}`}
      style={moodCssVars as React.CSSProperties}
    >
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <CartProvider>
          <div className="gallery-backdrop flex min-h-screen flex-col">
            <SiteHeader
              showMockPaymentsBadge={settings.showMockPaymentsBadge}
            />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-subtle bg-surface/80 py-10">
              <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-sm text-ink-muted sm:flex-row sm:items-center sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-display text-lg font-semibold text-ink">
                    SeikoShop
                  </span>
                  <span>
                    Archival prints &amp; matte vinyl stickers fulfilled via
                    Printful &amp; partner marketplaces.
                  </span>
                </div>
                <div className="flex items-center gap-4 text-xs font-medium text-ink-muted">
                  <span>Mood: {activeMood.name}</span>
                  <Link
                    href="/admin"
                    className="rounded-full border border-subtle bg-surface-alt px-3 py-1 text-ink-secondary transition-colors duration-150 hover:border-strong hover:text-ink"
                  >
                    Admin Controls
                  </Link>
                </div>
              </div>
            </footer>
          </div>
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
