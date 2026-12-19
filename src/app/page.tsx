import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { getStorefrontData } from "@/lib/queries";
import { getStorefrontSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

function formatMoney(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ asOf?: string }>;
}) {
  const [params, settings] = await Promise.all([
    searchParams,
    getStorefrontSettings(),
  ]);

  let asOfDate = new Date();
  if (params.asOf) {
    const candidate = new Date(
      params.asOf.length === 10 ? `${params.asOf}T12:00:00Z` : params.asOf
    );
    if (!Number.isNaN(candidate.getTime())) {
      asOfDate = candidate;
    }
  } else if (settings.asOfDateOverride) {
    const candidate = new Date(`${settings.asOfDateOverride}T12:00:00Z`);
    if (!Number.isNaN(candidate.getTime())) {
      asOfDate = candidate;
    }
  }

  const { resolution, featured, allThemes, allPublished } =
    await getStorefrontData(asOfDate, settings.pinThemeSlug || undefined);

  const primaryTheme = resolution.primaryTheme;

  const visibleArtworks =
    settings.filterThemeSlug && settings.filterThemeSlug !== "all"
      ? featured.filter((a) => a.themeSlugs.includes(settings.filterThemeSlug))
      : featured;

  const heroArtwork = visibleArtworks[0] ?? featured[0] ?? null;

  const countsByTheme = new Map<string, number>();
  for (const art of allPublished) {
    for (const slug of art.themeSlugs) {
      countsByTheme.set(slug, (countsByTheme.get(slug) ?? 0) + 1);
    }
  }

  const gridCols =
    settings.abVariant === "grid"
      ? "sm:grid-cols-2 lg:grid-cols-4"
      : "sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      {/* Exhibition Hero (Variant-driven from Admin Controls) */}
      {settings.abVariant === "grid" ? (
        <section className="hero-atmosphere p-7 sm:p-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div className="pill-soft inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold">
                <Sparkles
                  className="h-3.5 w-3.5"
                  style={{ color: primaryTheme?.theme.accentHex ?? "var(--accent)" }}
                />
                <span>{primaryTheme?.reason ?? "Curated Exhibition"}</span>
              </div>
              <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
                {primaryTheme?.theme.name ?? "Studio"} Print Wall
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-secondary">
                {primaryTheme?.theme.description ||
                  "Archival matte art prints and weatherproof kiss-cut stickers crafted in small seasonal editions."}
              </p>
            </div>
            {heroArtwork && (
              <Link
                href={`/art/${heroArtwork.slug}?theme=${encodeURIComponent(
                  heroArtwork.matchedThemeSlug
                )}`}
                className="btn-primary inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold active:scale-[0.99]"
              >
                Inspect Featured Piece
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </section>
      ) : settings.abVariant === "spotlight" && heroArtwork ? (
        <section className="hero-atmosphere p-7 sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Link
                href={`/art/${heroArtwork.slug}?theme=${encodeURIComponent(
                  heroArtwork.matchedThemeSlug
                )}`}
                className="art-frame group block overflow-hidden rounded-2xl p-3"
              >
                <div className="relative aspect-square overflow-hidden rounded-xl bg-surface-alt">
                  <img
                    src={heroArtwork.previewUrl}
                    alt={heroArtwork.title}
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                </div>
              </Link>
            </div>
            <div className="lg:col-span-7">
              <div className="pill-accent inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{primaryTheme?.reason ?? "Featured Spotlight"}</span>
              </div>
              <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
                {heroArtwork.title}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-secondary">
                {heroArtwork.description}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={`/art/${heroArtwork.slug}?theme=${encodeURIComponent(
                    heroArtwork.matchedThemeSlug
                  )}`}
                  className="btn-accent inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold active:scale-[0.99]"
                >
                  Choose Format &amp; Order
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link
                  href={`/themes/${primaryTheme?.theme.slug ?? "winter"}`}
                  className="btn-secondary inline-flex items-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold"
                >
                  Explore {primaryTheme?.theme.name ?? "Collection"}
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="hero-atmosphere p-7 sm:p-11">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="pill-soft inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold">
                <Sparkles
                  className="h-3.5 w-3.5"
                  style={{ color: primaryTheme?.theme.accentHex ?? "var(--accent)" }}
                />
                <span>{primaryTheme?.reason ?? "Curated Exhibition"}</span>
              </div>

              <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-6xl">
                {primaryTheme?.theme.name ?? "Studio Editions"}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">
                {primaryTheme?.theme.description ||
                  "Limited seasonal runs of archival matte prints and weatherproof kiss-cut stickers, curated automatically from the studio vault."}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {heroArtwork && (
                  <Link
                    href={`/art/${heroArtwork.slug}?theme=${encodeURIComponent(
                      heroArtwork.matchedThemeSlug
                    )}`}
                    className="btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold active:scale-[0.99]"
                  >
                    Inspect Featured Piece
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  href={`/themes/${primaryTheme?.theme.slug ?? "winter"}`}
                  className="btn-secondary inline-flex items-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold"
                >
                  Browse {primaryTheme?.theme.name ?? "Collection"}
                </Link>
              </div>

              {settings.showThemeFilterPills && (
                <div className="mt-9 flex flex-wrap gap-2">
                  {allThemes.map((t) => {
                    const isPrimary = t.slug === primaryTheme?.theme.slug;
                    return (
                      <Link
                        key={t.id}
                        href={`/themes/${t.slug}`}
                        className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                          isPrimary
                            ? "border-accent bg-accent/15 text-ink"
                            : "border-subtle bg-surface text-ink-secondary hover:border-strong hover:text-ink"
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: t.accentHex }}
                        />
                        <span>{t.name}</span>
                        <span className="tabular-nums text-ink-muted">
                          {countsByTheme.get(t.slug) ?? 0}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              {heroArtwork ? (
                <Link
                  href={`/art/${heroArtwork.slug}?theme=${encodeURIComponent(
                    heroArtwork.matchedThemeSlug
                  )}`}
                  className="art-frame group block overflow-hidden rounded-2xl p-4 transition-transform duration-200 ease-out hover:-translate-y-0.5"
                >
                  <div className="relative aspect-square overflow-hidden rounded-xl bg-surface-alt">
                    <img
                      src={heroArtwork.previewUrl}
                      alt={heroArtwork.title}
                      className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-5">
                      <div className="flex items-end justify-between gap-4">
                        <div>
                          <p className="text-xs font-semibold tracking-wide text-amber-200">
                            Featured Plate
                          </p>
                          <h2 className="mt-0.5 font-display text-2xl font-semibold text-white">
                            {heroArtwork.title}
                          </h2>
                        </div>
                        {heroArtwork.minPriceCents !== null && (
                          <span className="rounded-full bg-black/50 px-3 py-1 text-sm font-semibold tabular-nums text-white backdrop-blur-sm">
                            From {formatMoney(heroArtwork.minPriceCents)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="art-frame flex aspect-square items-center justify-center rounded-2xl p-8 text-center">
                  <div>
                    <p className="font-display text-2xl font-semibold text-ink">
                      No published artworks yet
                    </p>
                    <p className="mt-2 text-sm text-ink-secondary">
                      Open Admin Controls to bulk upload and tag pieces.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Curated Showcase Grid */}
      <section className="pt-14">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Current Rotation · {asOfDate.toISOString().slice(0, 10)} ·{" "}
              {visibleArtworks.length} piece{visibleArtworks.length === 1 ? "" : "s"}
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-ink">
              Now Hanging in the Gallery
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-ink-secondary">
            Pieces matching active seasons and studio selections rise to the front
            automatically. Purchased prints ship clean without preview watermarks.
          </p>
        </div>

        <div className={`mt-9 grid gap-7 ${gridCols}`}>
          {visibleArtworks.map((art) => (
            <Link
              key={art.id}
              href={`/art/${art.slug}?theme=${encodeURIComponent(
                art.matchedThemeSlug
              )}`}
              className="art-frame group flex flex-col overflow-hidden rounded-2xl p-3.5 transition-transform duration-200 ease-out hover:-translate-y-0.5"
            >
              <div className="relative aspect-square overflow-hidden rounded-xl bg-surface-alt">
                <img
                  src={art.previewUrl}
                  alt={art.title}
                  className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                />
                {settings.showCardThemeTags && art.themes.length > 0 && (
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {art.themes.slice(0, 2).map((t) => (
                      <span
                        key={t.id}
                        className="rounded-full border border-subtle px-2.5 py-0.5 text-xs font-semibold backdrop-blur-sm"
                        style={{
                          backgroundColor: "var(--badge-bg)",
                          color: "var(--badge-text)",
                        }}
                      >
                        {t.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between px-1.5 pb-1 pt-4">
                <div>
                  <h3 className="font-display text-xl font-semibold tracking-tight text-ink transition-colors duration-150 group-hover:text-accent">
                    {art.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-secondary">
                    {art.description || "Archival print and matte sticker edition."}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-subtle pt-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                    <span>{art.productCount} formats</span>
                    {art.externalListingCount > 0 && (
                      <>
                        <span>·</span>
                        <span className="text-ink-secondary">
                          +{art.externalListingCount} partner
                        </span>
                      </>
                    )}
                  </div>
                  <span className="text-sm font-bold tabular-nums text-accent">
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
