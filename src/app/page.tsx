import Link from "next/link";
import { ArrowUpRight, Calendar, Sparkles } from "lucide-react";
import { getStorefrontData } from "@/lib/queries";

export const dynamic = "force-dynamic";

function formatMoney(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ asOf?: string }>;
}) {
  const params = await searchParams;
  let asOfDate = new Date();
  let isSimulatedDate = false;

  if (params.asOf) {
    const candidate = new Date(
      params.asOf.length === 10 ? `${params.asOf}T12:00:00Z` : params.asOf
    );
    if (!Number.isNaN(candidate.getTime())) {
      asOfDate = candidate;
      isSimulatedDate = true;
    }
  }

  const { resolution, featured, allThemes, allPublished } =
    await getStorefrontData(asOfDate);

  const primaryTheme = resolution.primaryTheme;
  const heroArtwork = featured[0] ?? null;

  const countsByTheme = new Map<string, number>();
  for (const art of allPublished) {
    for (const slug of art.themeSlugs) {
      countsByTheme.set(slug, (countsByTheme.get(slug) ?? 0) + 1);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      {isSimulatedDate && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ember-500/35 bg-ember-500/10 px-4 py-3 text-xs text-ivory-100">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-ember-400" />
            <span>
              Date-travel preview active for{" "}
              <strong className="font-mono text-ember-400">
                {asOfDate.toISOString().slice(0, 10)}
              </strong>{" "}
              (Primary theme:{" "}
              <strong>{primaryTheme?.theme.name ?? "None"}</strong>)
            </span>
          </div>
          <Link
            href="/"
            className="font-mono text-[11px] uppercase tracking-[0.14em] text-ember-400 underline underline-offset-4 hover:text-ivory-50"
          >
            Return to today
          </Link>
        </div>
      )}

      {/* Atmospheric Exhibition Hero */}
      <section className="grid items-center gap-10 border-b border-white/[0.08] pb-16 pt-4 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-obsidian-850 px-3 py-1 text-[11px] font-mono uppercase tracking-[0.16em] text-ivory-300">
            <Sparkles
              className="h-3 w-3"
              style={{ color: primaryTheme?.theme.accentHex ?? "#e09f5a" }}
            />
            <span>{primaryTheme?.reason ?? "Curated Exhibition"}</span>
          </div>

          <h1 className="mt-6 font-serif text-5xl font-medium leading-[1.04] tracking-tight text-ivory-50 sm:text-6xl">
            {primaryTheme?.theme.name ?? "Nocturnal Editions"}
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-ivory-300">
            {primaryTheme?.theme.description ||
              "Limited seasonal runs of archival matte prints and weatherproof kiss-cut stickers, curated automatically from the studio vault."}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {heroArtwork && (
              <Link
                href={`/art/${heroArtwork.slug}?theme=${encodeURIComponent(
                  heroArtwork.matchedThemeSlug
                )}`}
                className="inline-flex items-center gap-2 rounded-md bg-ivory-50 px-5 py-3 text-sm font-medium text-obsidian-950 transition-transform duration-150 ease-out hover:bg-ivory-200 active:scale-[0.99]"
              >
                Inspect Featured Piece
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            )}
            <Link
              href={`/themes/${primaryTheme?.theme.slug ?? "winter"}`}
              className="inline-flex items-center gap-2 rounded-md border border-white/[0.12] bg-obsidian-850 px-5 py-3 text-sm text-ivory-100 transition-colors duration-150 hover:border-white/[0.24] hover:bg-obsidian-800"
            >
              Browse Full Theme
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap gap-2">
            {allThemes.map((t) => {
              const isPrimary = t.slug === primaryTheme?.theme.slug;
              return (
                <Link
                  key={t.id}
                  href={`/themes/${t.slug}`}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors duration-150 ${
                    isPrimary
                      ? "border-ember-400/50 bg-ember-500/15 text-ivory-50"
                      : "border-white/[0.08] bg-obsidian-900 text-ivory-300 hover:border-white/[0.2] hover:text-ivory-50"
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: t.accentHex }}
                  />
                  <span>{t.name}</span>
                  <span className="font-mono text-[10px] tabular-nums text-ivory-400">
                    {countsByTheme.get(t.slug) ?? 0}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6">
          {heroArtwork ? (
            <Link
              href={`/art/${heroArtwork.slug}?theme=${encodeURIComponent(
                heroArtwork.matchedThemeSlug
              )}`}
              className="art-frame group block overflow-hidden rounded-xl p-4 transition-transform duration-200 ease-out hover:-translate-y-0.5"
            >
              <div className="relative aspect-square overflow-hidden rounded-lg bg-obsidian-950">
                <img
                  src={heroArtwork.previewUrl}
                  alt={heroArtwork.title}
                  className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-obsidian-950/90 via-obsidian-950/35 to-transparent p-5">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ember-400">
                        Featured Plate · {heroArtwork.matchedThemeSlug}
                      </p>
                      <h2 className="mt-1 font-serif text-2xl text-ivory-50">
                        {heroArtwork.title}
                      </h2>
                    </div>
                    {heroArtwork.minPriceCents !== null && (
                      <span className="font-mono text-sm tabular-nums text-ivory-100">
                        From {formatMoney(heroArtwork.minPriceCents)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ) : (
            <div className="art-frame flex aspect-square items-center justify-center rounded-xl p-8 text-center">
              <div>
                <p className="font-serif text-2xl text-ivory-200">
                  No published artworks yet
                </p>
                <p className="mt-2 text-sm text-ivory-400">
                  Open the Studio panel to bulk upload and tag pieces.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Curated Showcase Grid */}
      <section className="pt-14">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-400">
              Current Rotation · {asOfDate.toISOString().slice(0, 10)}
            </p>
            <h2 className="mt-2 font-serif text-3xl tracking-tight text-ivory-50">
              Now Hanging in the Gallery
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-ivory-400">
            Pieces matching active calendar windows and studio overrides rise to
            the front automatically. Purchased prints ship clean without preview
            watermarks.
          </p>
        </div>

        <div className="mt-9 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((art) => (
            <Link
              key={art.id}
              href={`/art/${art.slug}?theme=${encodeURIComponent(
                art.matchedThemeSlug
              )}`}
              className="art-frame group flex flex-col overflow-hidden rounded-xl p-3.5 transition-transform duration-200 ease-out hover:-translate-y-0.5"
            >
              <div className="relative aspect-square overflow-hidden rounded-lg bg-obsidian-950">
                <img
                  src={art.previewUrl}
                  alt={art.title}
                  className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                  {art.themes.slice(0, 2).map((t) => (
                    <span
                      key={t.id}
                      className="rounded-full border border-white/[0.12] bg-obsidian-950/80 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ivory-100 backdrop-blur-sm"
                    >
                      {t.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between px-1 pb-1 pt-4">
                <div>
                  <h3 className="font-serif text-xl tracking-tight text-ivory-50 group-hover:text-ember-400">
                    {art.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ivory-400">
                    {art.description || "Archival print and matte sticker edition."}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ivory-400">
                    <span>{art.productCount} formats</span>
                    {art.externalListingCount > 0 && (
                      <>
                        <span>·</span>
                        <span className="text-ivory-300">
                          +{art.externalListingCount} partner
                        </span>
                      </>
                    )}
                  </div>
                  <span className="font-mono text-sm tabular-nums text-ember-400">
                    {art.minPriceCents !== null
                      ? `From ${formatMoney(art.minPriceCents)}`
                      : "Partner only"}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
