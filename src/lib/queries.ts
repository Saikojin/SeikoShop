import { desc, eq, gte, lt, and, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import {
  artworks,
  artworkProducts,
  artworkThemes,
  analyticsEvents,
  digestRuns,
  externalListings,
  merchandisingRules,
  mockEmails,
  orderItems,
  orders,
  productTemplates,
  themes,
} from "@/db/schema";
import {
  resolveStorefront,
  type ResolvableArtwork,
  type StorefrontResolution,
} from "./theme-resolver";
import { getPublicPreviewUrl } from "./storage";
import {
  buildWeeklyDigestReport,
  renderDigestEmail,
  type WeeklyDigestReport,
} from "./digest";
import { sendEmailMessage } from "./providers";
import { getAdminCredentials } from "./auth";

export type EnrichedArtwork = ResolvableArtwork & {
  previewUrl: string;
  themes: Array<{ id: string; slug: string; name: string; accentHex: string }>;
  minPriceCents: number | null;
  productCount: number;
  externalListingCount: number;
};

export async function getAllThemes() {
  const db = await getDb();
  await ensureSeeded(db);
  return db.select().from(themes).orderBy(themes.themeType, themes.name);
}

export async function getAllProductTemplates() {
  const db = await getDb();
  await ensureSeeded(db);
  return db
    .select()
    .from(productTemplates)
    .orderBy(productTemplates.retailPriceCents);
}

export async function getEnrichedArtworks(options?: {
  status?: "draft" | "published" | "archived";
}): Promise<EnrichedArtwork[]> {
  const db = await getDb();
  await ensureSeeded(db);

  const artRows = options?.status
    ? await db
        .select()
        .from(artworks)
        .where(eq(artworks.status, options.status))
        .orderBy(desc(artworks.createdAt))
    : await db.select().from(artworks).orderBy(desc(artworks.createdAt));

  if (artRows.length === 0) return [];

  const [allThemes, artThemeRows, artProdRows, templateRows, extRows] =
    await Promise.all([
      db.select().from(themes),
      db.select().from(artworkThemes),
      db.select().from(artworkProducts),
      db.select().from(productTemplates),
      db.select().from(externalListings),
    ]);

  const themeById = new Map(allThemes.map((t) => [t.id, t]));
  const templateById = new Map(templateRows.map((t) => [t.id, t]));

  const themesByArt = new Map<
    string,
    Array<{ id: string; slug: string; name: string; accentHex: string }>
  >();
  for (const row of artThemeRows) {
    const t = themeById.get(row.themeId);
    if (!t) continue;
    const list = themesByArt.get(row.artworkId) ?? [];
    list.push({ id: t.id, slug: t.slug, name: t.name, accentHex: t.accentHex });
    themesByArt.set(row.artworkId, list);
  }

  const priceStatsByArt = new Map<string, { min: number; count: number }>();
  for (const row of artProdRows) {
    if (!row.isEnabled) continue;
    const tpl = templateById.get(row.productTemplateId);
    if (!tpl || !tpl.isActive) continue;
    const price = row.priceOverrideCents ?? tpl.retailPriceCents;
    const curr = priceStatsByArt.get(row.artworkId);
    if (!curr) {
      priceStatsByArt.set(row.artworkId, { min: price, count: 1 });
    } else {
      priceStatsByArt.set(row.artworkId, {
        min: Math.min(curr.min, price),
        count: curr.count + 1,
      });
    }
  }

  const extCountByArt = new Map<string, number>();
  for (const ext of extRows) {
    if (!ext.isActive) continue;
    extCountByArt.set(ext.artworkId, (extCountByArt.get(ext.artworkId) ?? 0) + 1);
  }

  return artRows.map((a) => {
    const attachedThemes = themesByArt.get(a.id) ?? [];
    const stats = priceStatsByArt.get(a.id);
    return {
      ...a,
      previewUrl: getPublicPreviewUrl(a.previewStorageKey),
      themes: attachedThemes,
      themeSlugs: attachedThemes.map((t) => t.slug),
      minPriceCents: stats?.min ?? null,
      productCount: stats?.count ?? 0,
      externalListingCount: extCountByArt.get(a.id) ?? 0,
    };
  });
}

export async function getStorefrontData(
  asOfDate: Date = new Date(),
  pinThemeSlug?: string
): Promise<{
  resolution: StorefrontResolution;
  featured: Array<
    EnrichedArtwork & { matchedThemeSlug: string; matchScore: number }
  >;
  allThemes: Awaited<ReturnType<typeof getAllThemes>>;
  allPublished: EnrichedArtwork[];
}> {
  const db = await getDb();
  await ensureSeeded(db);

  const [allThemes, rules, allPublished] = await Promise.all([
    getAllThemes(),
    db.select().from(merchandisingRules),
    getEnrichedArtworks({ status: "published" }),
  ]);

  const effectiveRules = [...rules];
  if (pinThemeSlug) {
    const pinnedTheme = allThemes.find((t) => t.slug === pinThemeSlug);
    if (pinnedTheme) {
      effectiveRules.push({
        id: "admin-pin-override",
        themeId: pinnedTheme.id,
        label: `Pinned override: ${pinnedTheme.name}`,
        ruleType: "manual_override",
        priority: 9999,
        startMonthDay: null,
        endMonthDay: null,
        startsAt: null,
        endsAt: null,
        boostWeight: 500,
        isActive: true,
        sourceMetadata: null,
        createdAt: new Date(),
      });
    }
  }

  const resolution = resolveStorefront({
    asOfDate,
    themes: allThemes,
    rules: effectiveRules,
    artworks: allPublished,
    minFeaturedCount: 8,
  });

  const byId = new Map(allPublished.map((a) => [a.id, a]));
  const featured = resolution.featuredArtworks
    .map((item) => {
      const full = byId.get(item.id);
      if (!full) return null;
      return {
        ...full,
        matchedThemeSlug: item.matchedThemeSlug,
        matchScore: item.matchScore,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return {
    resolution,
    featured,
    allThemes,
    allPublished,
  };
}

export async function getArtworkDetailBySlug(slug: string) {
  const db = await getDb();
  await ensureSeeded(db);

  const [artwork] = await db
    .select()
    .from(artworks)
    .where(eq(artworks.slug, slug))
    .limit(1);

  if (!artwork) return null;

  const [artThemesRows, allThemes, artProdRows, allTemplates, extRows] =
    await Promise.all([
      db
        .select()
        .from(artworkThemes)
        .where(eq(artworkThemes.artworkId, artwork.id)),
      db.select().from(themes),
      db
        .select()
        .from(artworkProducts)
        .where(eq(artworkProducts.artworkId, artwork.id)),
      db.select().from(productTemplates),
      db
        .select()
        .from(externalListings)
        .where(
          and(
            eq(externalListings.artworkId, artwork.id),
            eq(externalListings.isActive, true)
          )
        ),
    ]);

  const themeById = new Map(allThemes.map((t) => [t.id, t]));
  const templateById = new Map(allTemplates.map((t) => [t.id, t]));

  const attachedThemes = artThemesRows
    .map((r) => themeById.get(r.themeId))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const products = artProdRows
    .filter((r) => r.isEnabled)
    .map((r) => {
      const tpl = templateById.get(r.productTemplateId);
      if (!tpl || !tpl.isActive) return null;
      return {
        artworkProductId: r.id,
        productTemplateId: tpl.id,
        slug: tpl.slug,
        label: tpl.label,
        category: tpl.category,
        dimensionsLabel: tpl.dimensionsLabel,
        priceCents: r.priceOverrideCents ?? tpl.retailPriceCents,
        providerVariantId: tpl.providerVariantId,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.priceCents - b.priceCents);

  return {
    ...artwork,
    previewUrl: getPublicPreviewUrl(artwork.previewStorageKey),
    themes: attachedThemes,
    products,
    externalListings: extRows,
  };
}

export async function computeLiveWeeklyDigest(asOfDate: Date = new Date()): Promise<WeeklyDigestReport> {
  const db = await getDb();
  await ensureSeeded(db);

  const periodEnd = new Date(asOfDate.getTime());
  const periodStart = new Date(asOfDate.getTime() - 7 * 24 * 60 * 60 * 1000);
  const prevStart = new Date(asOfDate.getTime() - 14 * 24 * 60 * 60 * 1000);

  const [allThemes, allRules, allArt, artThemeRows, currentEvents, prevEvents, paidOrders] =
    await Promise.all([
      db.select().from(themes),
      db.select().from(merchandisingRules),
      db.select().from(artworks).where(eq(artworks.status, "published")),
      db.select().from(artworkThemes),
      db
        .select()
        .from(analyticsEvents)
        .where(
          and(
            gte(analyticsEvents.createdAt, periodStart),
            lt(analyticsEvents.createdAt, periodEnd)
          )
        ),
      db
        .select()
        .from(analyticsEvents)
        .where(
          and(
            gte(analyticsEvents.createdAt, prevStart),
            lt(analyticsEvents.createdAt, periodStart)
          )
        ),
      db
        .select()
        .from(orders)
        .where(
          and(
            gte(orders.createdAt, periodStart),
            lt(orders.createdAt, periodEnd),
            inArray(orders.status, ["paid", "pod_submitted", "shipped", "delivered"])
          )
        ),
    ]);

  const publishedIds = new Set(allArt.map((a) => a.id));
  const themeById = new Map(allThemes.map((t) => [t.id, t]));
  const publishedCountsBySlug: Record<string, number> = {};
  for (const row of artThemeRows) {
    if (!publishedIds.has(row.artworkId)) continue;
    const t = themeById.get(row.themeId);
    if (!t) continue;
    publishedCountsBySlug[t.slug] = (publishedCountsBySlug[t.slug] ?? 0) + 1;
  }

  let currentOrderItems: Array<{
    matchedThemeSlug: string | null;
    quantity: number;
    unitPriceCents: number;
  }> = [];

  if (paidOrders.length > 0) {
    const paidOrderIds = paidOrders.map((o) => o.id);
    currentOrderItems = await db
      .select({
        matchedThemeSlug: orderItems.matchedThemeSlug,
        quantity: orderItems.quantity,
        unitPriceCents: orderItems.unitPriceCents,
      })
      .from(orderItems)
      .where(inArray(orderItems.orderId, paidOrderIds));
  }

  return buildWeeklyDigestReport({
    asOfDate,
    periodStart,
    periodEnd,
    themes: allThemes,
    rules: allRules,
    publishedCountsBySlug,
    currentEvents,
    previousEvents: prevEvents,
    currentOrderItems,
  });
}

export async function runAndDeliverWeeklyDigest(options?: {
  asOfDate?: Date;
  force?: boolean;
}) {
  const db = await getDb();
  await ensureSeeded(db);

  const asOfDate = options?.asOfDate ?? new Date();
  const report = await computeLiveWeeklyDigest(asOfDate);
  const periodStart = new Date(report.periodStartIso);
  const periodEnd = new Date(report.periodEndIso);

  // Align period boundaries to day granularity when checking idempotency unless forced
  const bucketStart = new Date(
    Date.UTC(
      periodStart.getUTCFullYear(),
      periodStart.getUTCMonth(),
      periodStart.getUTCDate()
    )
  );
  const bucketEnd = new Date(
    Date.UTC(
      periodEnd.getUTCFullYear(),
      periodEnd.getUTCMonth(),
      periodEnd.getUTCDate()
    )
  );

  if (!options?.force) {
    const existing = await db
      .select()
      .from(digestRuns)
      .where(
        and(
          eq(digestRuns.periodStart, bucketStart),
          eq(digestRuns.periodEnd, bucketEnd)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return {
        skipped: true,
        reason: "Digest already sent for this weekly window",
        report,
      };
    }
  }

  const recipientEmail = getAdminCredentials().email;
  const email = renderDigestEmail(report);

  await sendEmailMessage(db, {
    toEmail: recipientEmail,
    subject: email.subject,
    category: "weekly_digest",
    textBody: email.textBody,
    htmlBody: email.htmlBody,
  });

  await db
    .insert(digestRuns)
    .values({
      periodStart: options?.force ? periodStart : bucketStart,
      periodEnd: options?.force ? periodEnd : bucketEnd,
      recipientEmail,
      summaryJson: report as unknown as Record<string, unknown>,
    })
    .onConflictDoNothing();

  return {
    skipped: false,
    recipientEmail,
    subject: email.subject,
    report,
  };
}

export async function getRecentMockEmails(limitCount = 25) {
  const db = await getDb();
  await ensureSeeded(db);
  return db
    .select()
    .from(mockEmails)
    .orderBy(desc(mockEmails.createdAt))
    .limit(limitCount);
}
