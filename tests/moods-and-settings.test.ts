import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { DEFAULT_THEMES } from "@/db/seed-data";
import {
  DEFAULT_STOREFRONT_CONFIG,
  MOOD_DEFINITIONS,
  buildMoodCssVars,
  resolveMoodDefinition,
} from "@/lib/moods";
import { sanitizeStorefrontConfig } from "@/lib/settings";

describe("moods and thematic configurations", () => {
  it("provides a thematic mood configuration and Nano Banana backdrop asset for every meta-tag theme", () => {
    for (const theme of DEFAULT_THEMES) {
      const mood = MOOD_DEFINITIONS[theme.slug as keyof typeof MOOD_DEFINITIONS];
      expect(mood, `Missing mood config for theme ${theme.slug}`).toBeDefined();
      expect(mood.backdropFile).toBeTruthy();
      const diskPath = path.join(
        process.cwd(),
        "public",
        "moods",
        mood.backdropFile!
      );
      expect(
        fs.existsSync(diskPath),
        `Missing backdrop image at ${diskPath}`
      ).toBe(true);
    }

    expect(
      fs.existsSync(path.join(process.cwd(), "public", "moods", "seikoshop-mark.webp"))
    ).toBe(true);
  });

  it("includes both dark mood and lighter gallery moods and resolves auto mode dynamically", () => {
    expect(MOOD_DEFINITIONS["dark-obsidian"].isDark).toBe(true);
    expect(MOOD_DEFINITIONS["daylight-gallery"].isDark).toBe(false);
    expect(MOOD_DEFINITIONS["warm-linen"].isDark).toBe(false);

    expect(resolveMoodDefinition("auto", "winter").id).toBe("winter");
    expect(resolveMoodDefinition("auto", "fall").id).toBe("fall");
    expect(resolveMoodDefinition("auto", "fantasy").id).toBe("fantasy");
    expect(resolveMoodDefinition("auto", "dystopian").id).toBe("dystopian");
    expect(resolveMoodDefinition("dark-obsidian", "winter").id).toBe("dark-obsidian");

    const vars = buildMoodCssVars(MOOD_DEFINITIONS.winter, "./moods");
    expect(vars["--bg-canvas"]).toBe("#f1f6fb");
    expect(vars["--hero-backdrop-url"]).toContain("winter-bg.webp");
  });

  it("hides admin-moved controls from the main page by default and sanitizes config payloads", () => {
    expect(DEFAULT_STOREFRONT_CONFIG.showMockPaymentsBadge).toBe(false);
    expect(DEFAULT_STOREFRONT_CONFIG.showCardThemeTags).toBe(false);
    expect(DEFAULT_STOREFRONT_CONFIG.showThemeFilterPills).toBe(false);
    expect(DEFAULT_STOREFRONT_CONFIG.mood).toBe("auto");

    const sanitized = sanitizeStorefrontConfig({
      mood: "invalid-mood" as never,
      abVariant: "grid",
      asOfDateOverride: "2027-10-15",
      pinThemeSlug: "fantasy",
      filterThemeSlug: "winter",
      showCardThemeTags: true,
    });
    expect(sanitized.mood).toBe("auto");
    expect(sanitized.abVariant).toBe("grid");
    expect(sanitized.asOfDateOverride).toBe("2027-10-15");
    expect(sanitized.pinThemeSlug).toBe("fantasy");
    expect(sanitized.filterThemeSlug).toBe("winter");
    expect(sanitized.showCardThemeTags).toBe(true);
    expect(sanitized.showMockPaymentsBadge).toBe(false);
  });
});
