import type { Metadata } from "next";
import { Cormorant_Garamond, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartContext";
import { SiteHeader } from "@/components/SiteHeader";
import { CartDrawer } from "@/components/CartDrawer";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-serif",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "SeikoShop | Dark Moody Print & Sticker Showcase",
  description:
    "Curated archival art prints and matte vinyl stickers rotating dynamically by season and theme.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${inter.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-screen bg-obsidian-950 font-sans text-ivory-50 antialiased">
        <CartProvider>
          <div className="gallery-backdrop flex min-h-screen flex-col">
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-white/[0.08] bg-obsidian-950/90 py-10">
              <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-xs text-ivory-400 sm:flex-row sm:items-center sm:px-6 lg:px-8">
                <div>
                  <span className="font-serif text-base text-ivory-100">
                    SeikoShop
                  </span>
                  <span className="ml-3">
                    Archival prints &amp; vinyl stickers fulfilled via Printful
                    &amp; partner marketplaces.
                  </span>
                </div>
                <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-ivory-400">
                  Preview watermark active · Mock payment rail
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
