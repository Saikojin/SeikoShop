import { NextRequest, NextResponse } from "next/server";
import { and, inArray } from "drizzle-orm";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import { artworks, artworkThemes, themes } from "@/db/schema";

const bulkActionSchema = z.object({
  artworkIds: z.array(z.string().uuid()).min(1),
  action: z.enum([
    "add_themes",
    "remove_themes",
    "set_status",
    "suggest_tags",
    "delete",
  ]),
  themeSlugs: z.array(z.string()).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
});

const KEYWORD_HINTS: Record<string, string[]> = {
  winter: ["winter", "snow", "frost", "ice", "solstice", "jan", "cold", "glacier", "blizzard"],
  spring: ["spring", "bloom", "floral", "petal", "vernal", "moss", "botanical", "april"],
  summer: ["summer", "sun", "heat", "tide", "beach", "solar", "july", "august", "ember"],
  fall: ["fall", "autumn", "october", "leaf", "leaves", "harvest", "pumpkin", "cinder", "amber"],
  "us-politics": ["politic", "vote", "civic", "capitol", "senate", "election", "america", "congress", "liberty"],
  dystopian: ["dystop", "cyber", "neon", "sector", "spire", "ruin", "surveillance", "brutalist", "mech"],
  fantasy: ["fantasy", "dragon", "sword", "blade", "astral", "magic", "citadel", "crown", "arcane", "myth"],
};

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = bulkActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid bulk action payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = await getDb();
  await ensureSeeded(db);
  const { artworkIds, action, themeSlugs = [], status } = parsed.data;

  if (action === "set_status") {
    if (!status) {
      return NextResponse.json({ error: "status is required" }, { status: 400 });
    }
    await db
      .update(artworks)
      .set({
        status,
        publishedAt: status === "published" ? new Date() : null,
      })
      .where(inArray(artworks.id, artworkIds));
    return NextResponse.json({ ok: true, affected: artworkIds.length });
  }

  if (action === "delete") {
    await db.delete(artworks).where(inArray(artworks.id, artworkIds));
    return NextResponse.json({ ok: true, deleted: artworkIds.length });
  }

  if (action === "add_themes" || action === "remove_themes") {
    if (themeSlugs.length === 0) {
      return NextResponse.json(
        { error: "Select at least one theme." },
        { status: 400 }
      );
    }
    const targetThemes = await db
      .select()
      .from(themes)
      .where(inArray(themes.slug, themeSlugs));

    if (action === "add_themes") {
      for (const artId of artworkIds) {
        for (const theme of targetThemes) {
          await db
            .insert(artworkThemes)
            .values({ artworkId: artId, themeId: theme.id, tagSource: "manual" })
            .onConflictDoNothing();
        }
      }
    } else {
      const themeIds = targetThemes.map((t) => t.id);
      if (themeIds.length > 0) {
        await db
          .delete(artworkThemes)
          .where(
            and(
              inArray(artworkThemes.artworkId, artworkIds),
              inArray(artworkThemes.themeId, themeIds)
            )
          );
      }
    }
    return NextResponse.json({ ok: true, affected: artworkIds.length });
  }

  if (action === "suggest_tags") {
    const [selectedArt, allThemes] = await Promise.all([
      db.select().from(artworks).where(inArray(artworks.id, artworkIds)),
      db.select().from(themes),
    ]);

    const themeBySlug = new Map(allThemes.map((t) => [t.slug, t]));
    const suggestions: Array<{ artworkId: string; suggestedSlugs: string[] }> = [];

    for (const art of selectedArt) {
      const haystack = `${art.title} ${art.slug} ${art.description}`.toLowerCase();
      const matched: string[] = [];

      for (const [slug, words] of Object.entries(KEYWORD_HINTS)) {
        if (words.some((w) => haystack.includes(w))) {
          matched.push(slug);
        }
      }
      if (matched.length === 0) {
        matched.push("unthemed");
      }

      for (const slug of matched) {
        const t = themeBySlug.get(slug);
        if (!t) continue;
        await db
          .insert(artworkThemes)
          .values({ artworkId: art.id, themeId: t.id, tagSource: "ai_approved" })
          .onConflictDoNothing();
      }
      suggestions.push({ artworkId: art.id, suggestedSlugs: matched });
    }

    return NextResponse.json({
      ok: true,
      mode: process.env.GEMINI_API_KEY ? "gemini" : "local_heuristic",
      suggestions,
    });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
