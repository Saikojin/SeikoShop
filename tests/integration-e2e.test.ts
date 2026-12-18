import fs from "fs/promises";
import os from "os";
import path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createInMemoryTestDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import {
  artworks,
  artworkThemes,
  merchandisingRules,
  themes,
} from "@/db/schema";
import { resolveStorefront } from "@/lib/theme-resolver";

describe("database seed and seasonal storefront integration", () => {
  let tempStorageDir = "";

  beforeAll(async () => {
    tempStorageDir = await fs.mkdtemp(path.join(os.tmpdir(), "seikoshop-test-"));
    process.env.LOCAL_STORAGE_DIR = tempStorageDir;
  });

  afterAll(async () => {
    delete process.env.LOCAL_STORAGE_DIR;
    if (tempStorageDir) {
      await fs.rm(tempStorageDir, { recursive: true, force: true });
    }
  });

  it("seeds themes, calendar rules, and demo artworks in real Postgres (PGlite) and resolves winter in Jan vs fall in Oct", async () => {
    const { db, close } = await createInMemoryTestDb();
    try {
      await ensureSeeded(db);

      const [allThemes, allRules, allArt, artThemeLinks] = await Promise.all([
        db.select().from(themes),
        db.select().from(merchandisingRules),
        db.select().from(artworks).where(eq(artworks.status, "published")),
        db.select().from(artworkThemes),
      ]);

      expect(allThemes.length).toBeGreaterThanOrEqual(8);
      expect(allRules.length).toBeGreaterThanOrEqual(4);
      expect(allArt.length).toBeGreaterThanOrEqual(8);

      const slugByThemeId = new Map(allThemes.map((t) => [t.id, t.slug]));
      const resolvable = allArt.map((a) => ({
        ...a,
        themeSlugs: artThemeLinks
          .filter((l) => l.artworkId === a.id)
          .map((l) => slugByThemeId.get(l.themeId))
          .filter((s): s is string => Boolean(s)),
      }));

      const jan = resolveStorefront({
        asOfDate: new Date("2027-01-15T12:00:00Z"),
        themes: allThemes,
        rules: allRules,
        artworks: resolvable,
      });
      expect(jan.primaryTheme?.theme.slug).toBe("winter");
      expect(jan.featuredArtworks[0].themeSlugs).toContain("winter");

      const oct = resolveStorefront({
        asOfDate: new Date("2027-10-15T12:00:00Z"),
        themes: allThemes,
        rules: allRules,
        artworks: resolvable,
      });
      expect(oct.primaryTheme?.theme.slug).toBe("fall");
      expect(oct.featuredArtworks[0].themeSlugs).toContain("fall");
    } finally {
      await close();
    }
  }, 30000);
});
