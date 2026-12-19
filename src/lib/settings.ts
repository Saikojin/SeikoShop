import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import { storefrontSettings } from "@/db/schema";
import {
  DEFAULT_STOREFRONT_CONFIG,
  VALID_MOOD_SELECTIONS,
  type AbVariant,
  type MoodSelection,
  type StorefrontConfig,
} from "./moods";

const SETTINGS_ROW_ID = "default";

export function sanitizeStorefrontConfig(
  input: Partial<StorefrontConfig> | Record<string, unknown>
): StorefrontConfig {
  const moodRaw = typeof input.mood === "string" ? input.mood : DEFAULT_STOREFRONT_CONFIG.mood;
  const mood: MoodSelection = VALID_MOOD_SELECTIONS.has(moodRaw)
    ? (moodRaw as MoodSelection)
    : DEFAULT_STOREFRONT_CONFIG.mood;

  const variantRaw =
    typeof input.abVariant === "string"
      ? input.abVariant
      : DEFAULT_STOREFRONT_CONFIG.abVariant;
  const abVariant: AbVariant =
    variantRaw === "editorial" || variantRaw === "grid" || variantRaw === "spotlight"
      ? variantRaw
      : DEFAULT_STOREFRONT_CONFIG.abVariant;

  const asOfRaw =
    typeof input.asOfDateOverride === "string" ? input.asOfDateOverride.trim() : "";
  const asOfDateOverride = /^\d{4}-\d{2}-\d{2}$/.test(asOfRaw) ? asOfRaw : "";

  const pinThemeSlug =
    typeof input.pinThemeSlug === "string" ? input.pinThemeSlug.trim() : "";

  const filterThemeSlug =
    typeof input.filterThemeSlug === "string" && input.filterThemeSlug.trim()
      ? input.filterThemeSlug.trim()
      : "all";

  return {
    mood,
    abVariant,
    asOfDateOverride,
    pinThemeSlug,
    filterThemeSlug,
    showMockPaymentsBadge: Boolean(input.showMockPaymentsBadge),
    showCardThemeTags: Boolean(input.showCardThemeTags),
    showThemeFilterPills: Boolean(input.showThemeFilterPills),
  };
}

export async function getStorefrontSettings(): Promise<StorefrontConfig> {
  const db = await getDb();
  await ensureSeeded(db);

  const rows = await db
    .select()
    .from(storefrontSettings)
    .where(eq(storefrontSettings.id, SETTINGS_ROW_ID))
    .limit(1);

  const row = rows[0];
  if (!row) {
    return { ...DEFAULT_STOREFRONT_CONFIG };
  }

  return sanitizeStorefrontConfig({
    mood: row.mood as MoodSelection,
    abVariant: row.abVariant,
    asOfDateOverride: row.asOfDateOverride,
    pinThemeSlug: row.pinThemeSlug,
    filterThemeSlug: row.filterThemeSlug,
    showMockPaymentsBadge: row.showMockPaymentsBadge,
    showCardThemeTags: row.showCardThemeTags,
    showThemeFilterPills: row.showThemeFilterPills,
  });
}

export async function updateStorefrontSettings(
  patch: Partial<StorefrontConfig>
): Promise<StorefrontConfig> {
  const db = await getDb();
  await ensureSeeded(db);

  const current = await getStorefrontSettings();
  const next = sanitizeStorefrontConfig({ ...current, ...patch });

  await db
    .insert(storefrontSettings)
    .values({
      id: SETTINGS_ROW_ID,
      mood: next.mood,
      abVariant: next.abVariant,
      asOfDateOverride: next.asOfDateOverride,
      pinThemeSlug: next.pinThemeSlug,
      filterThemeSlug: next.filterThemeSlug,
      showMockPaymentsBadge: next.showMockPaymentsBadge,
      showCardThemeTags: next.showCardThemeTags,
      showThemeFilterPills: next.showThemeFilterPills,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: storefrontSettings.id,
      set: {
        mood: next.mood,
        abVariant: next.abVariant,
        asOfDateOverride: next.asOfDateOverride,
        pinThemeSlug: next.pinThemeSlug,
        filterThemeSlug: next.filterThemeSlug,
        showMockPaymentsBadge: next.showMockPaymentsBadge,
        showCardThemeTags: next.showCardThemeTags,
        showThemeFilterPills: next.showThemeFilterPills,
        updatedAt: new Date(),
      },
    });

  return next;
}
