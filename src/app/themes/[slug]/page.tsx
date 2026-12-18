import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAllThemes, getEnrichedArtworks } from "@/lib/queries";

export const dynamic = "force-dynamic";

function formatMoney(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export default async function ThemeCollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [allThemes, allPublished] = await Promise.all([
    getAllThemes(),
    getEnrichedArtworks({ status: "published" }),
  ]);

  const theme = allThemes.find((t) => t.slug === slug);
  if (!theme) notFound();

  const matching = allPublished.filter((a) => a.themeSlugs.includes(theme.slug));

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-ivory-400 transition-colors duration-150 hover:text-ivory-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Exhibition
      </Link>

      <div className="mt-6 border-b border-white/[0.08] pb-10">
        <div className="flex items-center gap-2.5">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: theme.accentHex }}
          />
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-400">
            {theme.themeType} collection · {matching.length} piece
            {matching.length === 1 ? "" : "s"}
          </span>
        </div>
        <h1 className="mt-3 font-serif text-5xl font-medium tracking-tight text-ivory-50">
          {theme.name}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ivory-300">
          {theme.description}
        </p>
      </div>

      {matching.length === 0 ? (
        <div className="art-frame mt-12 rounded-xl p-12 text-center">
          <p className="font-serif text-2xl text-ivory-200">
            No published artworks tagged with {theme.name} yet
          </p>
          <p className="mt-2 text-sm text-ivory-400">
            Upload new works in Studio and assign the {theme.name} tag to
            populate this room automatically.
          </p>
          <Link
            href="/admin"
            className="mt-5 inline-block rounded-md bg-ember-500 px-4 py-2.5 text-xs font-medium text-obsidian-950 hover:bg-ember-400"
          >
            Open Bulk Uploader
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {matching.map((art) => (
            <Link
              key={art.id}
              href={`/art/${art.slug}?theme=${encodeURIComponent(theme.slug)}`}
              className="art-frame group flex flex-col overflow-hidden rounded-xl p-3.5 transition-transform duration-200 ease-out hover:-translate-y-0.5"
            >
              <div className="relative aspect-square overflow-hidden rounded-lg bg-obsidian-950">
                <img
                  src={art.previewUrl}
                  alt={art.title}
                  className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <div className="mt-4 flex items-end justify-between px-1 pb-1">
                <div>
                  <h2 className="font-serif text-xl text-ivory-50 group-hover:text-ember-400">
                    {art.title}
                  </h2>
                  <p className="mt-1 font-mono text-[11px] tabular-nums text-ivory-400">
                    {art.widthPx} x {art.heightPx} px master
                  </p>
                </div>
                {art.minPriceCents !== null && (
                  <span className="font-mono text-sm tabular-nums text-ember-400">
                    From {formatMoney(art.minPriceCents)}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
