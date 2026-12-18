import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getArtworkDetailBySlug } from "@/lib/queries";
import { ArtworkDetailClient } from "@/components/ArtworkDetailClient";

export const dynamic = "force-dynamic";

export default async function ArtworkDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ theme?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const artwork = await getArtworkDetailBySlug(slug);

  if (!artwork || artwork.status !== "published") {
    notFound();
  }

  const activeThemeSlug =
    query.theme || artwork.themes[0]?.slug || "unthemed";

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="mb-8 inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-ivory-400 transition-colors duration-150 hover:text-ivory-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Exhibition
      </Link>

      <ArtworkDetailClient
        artwork={artwork}
        activeThemeSlug={activeThemeSlug}
      />
    </div>
  );
}
