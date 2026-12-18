import { NextRequest, NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import {
  artworks,
  artworkThemes,
  externalListings,
  themes,
} from "@/db/schema";

const patchSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  description: z.string().max(1200).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  themeSlugs: z.array(z.string()).optional(),
  externalListings: z
    .array(
      z.object({
        marketplace: z.enum(["redbubble", "inprnt", "society6", "other"]),
        label: z.string().min(1).max(100),
        externalUrl: z.string().url(),
      })
    )
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = await getDb();
  await ensureSeeded(db);

  const updateFields: Partial<typeof artworks.$inferInsert> = {};
  if (parsed.data.title !== undefined) updateFields.title = parsed.data.title;
  if (parsed.data.description !== undefined)
    updateFields.description = parsed.data.description;
  if (parsed.data.status !== undefined) {
    updateFields.status = parsed.data.status;
    updateFields.publishedAt =
      parsed.data.status === "published" ? new Date() : null;
  }

  if (Object.keys(updateFields).length > 0) {
    await db.update(artworks).set(updateFields).where(eq(artworks.id, id));
  }

  if (parsed.data.themeSlugs !== undefined) {
    await db.delete(artworkThemes).where(eq(artworkThemes.artworkId, id));
    if (parsed.data.themeSlugs.length > 0) {
      const targetThemes = await db
        .select()
        .from(themes)
        .where(inArray(themes.slug, parsed.data.themeSlugs));
      for (const theme of targetThemes) {
        await db
          .insert(artworkThemes)
          .values({ artworkId: id, themeId: theme.id, tagSource: "manual" })
          .onConflictDoNothing();
      }
    }
  }

  if (parsed.data.externalListings !== undefined) {
    await db.delete(externalListings).where(eq(externalListings.artworkId, id));
    for (const listing of parsed.data.externalListings) {
      await db.insert(externalListings).values({
        artworkId: id,
        marketplace: listing.marketplace,
        label: listing.label,
        externalUrl: listing.externalUrl,
        isActive: true,
      });
    }
  }

  return NextResponse.json({ ok: true });
}
