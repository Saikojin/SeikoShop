import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  getAllProductTemplates,
  getAllThemes,
  getEnrichedArtworks,
} from "@/lib/queries";
import { getDb } from "@/db";
import { externalListings } from "@/db/schema";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await getDb();
  const [artworks, themes, templates, listings] = await Promise.all([
    getEnrichedArtworks(),
    getAllThemes(),
    getAllProductTemplates(),
    db.select().from(externalListings),
  ]);

  const listingsByArt = new Map<string, typeof listings>();
  for (const item of listings) {
    const arr = listingsByArt.get(item.artworkId) ?? [];
    arr.push(item);
    listingsByArt.set(item.artworkId, arr);
  }

  return NextResponse.json({
    artworks: artworks.map((a) => ({
      ...a,
      externalListings: listingsByArt.get(a.id) ?? [],
    })),
    themes,
    templates,
  });
}
