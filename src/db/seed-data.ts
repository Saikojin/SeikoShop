import sharp from "sharp";
import { eq } from "drizzle-orm";
import type { SeikoDb } from "./index";
import {
  artworks,
  artworkProducts,
  artworkThemes,
  analyticsEvents,
  externalListings,
  merchandisingRules,
  productTemplates,
  themes,
} from "./schema";
import { processUploadedArtwork } from "@/lib/image-pipeline";
import { putObject } from "@/lib/storage";

export const DEFAULT_THEMES = [
  {
    slug: "winter",
    name: "Winter",
    themeType: "seasonal" as const,
    description: "Frostbound nocturnal landscapes, cold metal, and solstice silence.",
    accentHex: "#7ca6c9",
  },
  {
    slug: "spring",
    name: "Spring",
    themeType: "seasonal" as const,
    description: "Botanical overgrowth, mist, and vernal thaw studies.",
    accentHex: "#7fb38a",
  },
  {
    slug: "summer",
    name: "Summer",
    themeType: "seasonal" as const,
    description: "Scorched horizons, golden hour silhouettes, and coastal haze.",
    accentHex: "#e09f5a",
  },
  {
    slug: "fall",
    name: "Fall",
    themeType: "seasonal" as const,
    description: "Amber foliage, October fog, and harvest twilight.",
    accentHex: "#c96b3c",
  },
  {
    slug: "us-politics",
    name: "US Politics",
    themeType: "topical" as const,
    description: "Editorial satire, civic iconography, and stark screenprint posters.",
    accentHex: "#c85a5a",
  },
  {
    slug: "dystopian",
    name: "Dystopian",
    themeType: "topical" as const,
    description: "Brutalist megastructures, neon rain, and surveillance ruins.",
    accentHex: "#a874c9",
  },
  {
    slug: "fantasy",
    name: "Fantasy",
    themeType: "topical" as const,
    description: "Mythic blades, dark citadels, and arcane relics.",
    accentHex: "#d4a64a",
  },
  {
    slug: "unthemed",
    name: "Evergreen Studio",
    themeType: "evergreen" as const,
    description: "Timeless studio studies available year round.",
    accentHex: "#a69d90",
  },
];

export const DEFAULT_PRODUCT_TEMPLATES = [
  {
    slug: "sticker-3x3",
    podProvider: "printful",
    providerVariantId: "10163",
    label: "3x3 Kiss-Cut Sticker",
    category: "sticker" as const,
    dimensionsLabel: "3 x 3 in, matte vinyl",
    baseCostCents: 229,
    retailPriceCents: 600,
    minWidthPx: 900,
    minHeightPx: 900,
    requiresAlpha: false,
  },
  {
    slug: "sticker-4x4",
    podProvider: "printful",
    providerVariantId: "10164",
    label: "4x4 Kiss-Cut Sticker",
    category: "sticker" as const,
    dimensionsLabel: "4 x 4 in, matte vinyl",
    baseCostCents: 279,
    retailPriceCents: 800,
    minWidthPx: 1200,
    minHeightPx: 1200,
    requiresAlpha: false,
  },
  {
    slug: "print-12x16",
    podProvider: "printful",
    providerVariantId: "1",
    label: "12x16 Matte Art Print",
    category: "print" as const,
    dimensionsLabel: "12 x 16 in, archival giclee",
    baseCostCents: 1150,
    retailPriceCents: 3200,
    minWidthPx: 1600,
    minHeightPx: 1600,
    requiresAlpha: false,
  },
  {
    slug: "print-18x24",
    podProvider: "printful",
    providerVariantId: "2",
    label: "18x24 Gallery Art Print",
    category: "print" as const,
    dimensionsLabel: "18 x 24 in, heavyweight matte",
    baseCostCents: 1650,
    retailPriceCents: 4800,
    minWidthPx: 2000,
    minHeightPx: 2000,
    requiresAlpha: false,
  },
];

const DEFAULT_CALENDAR_RULES = [
  {
    themeSlug: "winter",
    label: "Winter Solstice Window (Dec to Feb)",
    startMonthDay: "12-01",
    endMonthDay: "02-28",
    priority: 10,
  },
  {
    themeSlug: "spring",
    label: "Spring Bloom Window (Mar to May)",
    startMonthDay: "03-01",
    endMonthDay: "05-31",
    priority: 10,
  },
  {
    themeSlug: "summer",
    label: "Summer Heat Window (Jun to Aug)",
    startMonthDay: "06-01",
    endMonthDay: "08-31",
    priority: 10,
  },
  {
    themeSlug: "fall",
    label: "Autumn Harvest Window (Sep to Nov)",
    startMonthDay: "09-01",
    endMonthDay: "11-30",
    priority: 10,
  },
];

async function generateDemoArtBuffer(params: {
  title: string;
  bg1: string;
  bg2: string;
  accent: string;
  accent2: string;
  motif: "moon" | "tower" | "leaves" | "monolith" | "crown" | "waves" | "capitol" | "bloom";
}): Promise<Buffer> {
  const w = 2200;
  const h = 2200;

  let shapeSvg = "";
  if (params.motif === "moon") {
    shapeSvg = `
      <circle cx="1100" cy="760" r="340" fill="${params.accent}" opacity="0.92"/>
      <circle cx="1220" cy="710" r="310" fill="${params.bg1}"/>
      <path d="M0 1560 L480 1120 L920 1440 L1460 980 L1940 1380 L2200 1240 L2200 2200 L0 2200 Z" fill="#090b10"/>
      <path d="M0 1760 L620 1380 L1220 1660 L1780 1320 L2200 1580 L2200 2200 L0 2200 Z" fill="${params.accent2}" opacity="0.28"/>`;
  } else if (params.motif === "leaves") {
    shapeSvg = `
      <circle cx="1100" cy="940" r="460" fill="${params.accent}" opacity="0.88"/>
      <path d="M1100 420 C1380 760 1520 1180 1100 1760 C680 1180 820 760 1100 420 Z" fill="${params.bg1}" opacity="0.82"/>
      <line x1="1100" y1="540" x2="1100" y2="1760" stroke="${params.accent2}" stroke-width="14"/>
      <path d="M0 1780 Q1100 1520 2200 1820 L2200 2200 L0 2200 Z" fill="#120b09"/>`;
  } else if (params.motif === "tower") {
    shapeSvg = `
      <rect x="860" y="340" width="480" height="1620" fill="#0b0a12" stroke="${params.accent}" stroke-width="6"/>
      <rect x="940" y="440" width="90" height="1400" fill="${params.accent}" opacity="0.16"/>
      <rect x="1160" y="540" width="70" height="1280" fill="${params.accent2}" opacity="0.24"/>
      <circle cx="1100" cy="300" r="110" fill="${params.accent}" opacity="0.85"/>
      <line x1="200" y1="1860" x2="2000" y2="1860" stroke="${params.accent2}" stroke-width="8" opacity="0.7"/>`;
  } else if (params.motif === "crown") {
    shapeSvg = `
      <polygon points="1100,320 1240,980 1780,1100 1240,1220 1100,1880 960,1220 420,1100 960,980" fill="${params.accent}" opacity="0.9"/>
      <circle cx="1100" cy="1100" r="240" fill="${params.bg1}" stroke="${params.accent2}" stroke-width="12"/>
      <circle cx="1100" cy="1100" r="95" fill="${params.accent2}"/>`;
  } else if (params.motif === "capitol") {
    shapeSvg = `
      <path d="M520 1720 L1680 1720 L1680 1580 L520 1580 Z" fill="${params.accent}"/>
      <rect x="640" y="1060" width="920" height="520" fill="#111015" stroke="${params.accent2}" stroke-width="8"/>
      <path d="M740 1060 A360 360 0 0 1 1460 1060 Z" fill="${params.accent}" opacity="0.82"/>
      <line x1="780" y1="1060" x2="780" y2="1580" stroke="${params.accent2}" stroke-width="14"/>
      <line x1="940" y1="1060" x2="940" y2="1580" stroke="${params.accent2}" stroke-width="14"/>
      <line x1="1100" y1="1060" x2="1100" y2="1580" stroke="${params.accent2}" stroke-width="14"/>
      <line x1="1260" y1="1060" x2="1260" y2="1580" stroke="${params.accent2}" stroke-width="14"/>
      <line x1="1420" y1="1060" x2="1420" y2="1580" stroke="${params.accent2}" stroke-width="14"/>`;
  } else if (params.motif === "bloom") {
    shapeSvg = `
      <circle cx="1100" cy="880" r="300" fill="${params.accent}" opacity="0.72"/>
      <circle cx="880" cy="1080" r="240" fill="${params.accent2}" opacity="0.65"/>
      <circle cx="1320" cy="1080" r="240" fill="${params.accent2}" opacity="0.65"/>
      <circle cx="1100" cy="1040" r="130" fill="${params.bg1}"/>
      <line x1="1100" y1="1170" x2="1100" y2="1920" stroke="${params.accent}" stroke-width="16"/>`;
  } else if (params.motif === "waves") {
    shapeSvg = `
      <circle cx="1100" cy="780" r="380" fill="${params.accent}" opacity="0.9"/>
      <path d="M0 1320 Q550 1160 1100 1320 T2200 1320 L2200 2200 L0 2200 Z" fill="#140f0c"/>
      <path d="M0 1560 Q550 1420 1100 1560 T2200 1560 L2200 2200 L0 2200 Z" fill="${params.accent2}" opacity="0.32"/>`;
  } else {
    shapeSvg = `
      <rect x="740" y="420" width="720" height="1360" fill="#101014" stroke="${params.accent}" stroke-width="10"/>
      <circle cx="1100" cy="860" r="210" fill="none" stroke="${params.accent2}" stroke-width="14"/>
      <line x1="1100" y1="420" x2="1100" y2="1780" stroke="${params.accent}" stroke-width="4" opacity="0.5"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${params.bg1}"/>
        <stop offset="100%" stop-color="${params.bg2}"/>
      </linearGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#bg)"/>
    <rect x="90" y="90" width="${w - 180}" height="${h - 180}" fill="none" stroke="rgba(250,247,242,0.14)" stroke-width="4"/>
    ${shapeSvg}
  </svg>`;

  return sharp(Buffer.from(svg, "utf8")).png().toBuffer();
}

let bootstrapComplete = false;

export async function ensureSeeded(db: SeikoDb): Promise<void> {
  if (bootstrapComplete) return;

  // 1. Themes
  for (const theme of DEFAULT_THEMES) {
    await db
      .insert(themes)
      .values(theme)
      .onConflictDoNothing({ target: themes.slug });
  }

  const allThemes = await db.select().from(themes);
  const themeBySlug = new Map(allThemes.map((t) => [t.slug, t]));

  // 2. Product templates
  for (const tpl of DEFAULT_PRODUCT_TEMPLATES) {
    await db
      .insert(productTemplates)
      .values(tpl)
      .onConflictDoNothing({ target: productTemplates.slug });
  }

  // 3. Seasonal calendar rules (only seed if empty)
  const existingRules = await db.select().from(merchandisingRules);
  if (existingRules.length === 0) {
    for (const rule of DEFAULT_CALENDAR_RULES) {
      const theme = themeBySlug.get(rule.themeSlug);
      if (!theme) continue;
      await db.insert(merchandisingRules).values({
        themeId: theme.id,
        label: rule.label,
        ruleType: "calendar_window",
        priority: rule.priority,
        startMonthDay: rule.startMonthDay,
        endMonthDay: rule.endMonthDay,
        boostWeight: 100,
        isActive: true,
      });
    }
  }

  // 4. Demo showcase artworks (only seed if empty)
  const existingArt = await db.select({ id: artworks.id }).from(artworks);
  if (existingArt.length === 0) {
    const allTemplates = await db.select().from(productTemplates);
    const demoPieces = [
      {
        slug: "solstice-ridge-nocturne",
        title: "Solstice Ridge Nocturne",
        description:
          "Cold lunar arc suspended above obsidian winter peaks. Archival pigment ink study.",
        themes: ["winter", "fantasy"],
        bg1: "#0c131d",
        bg2: "#182738",
        accent: "#b5d5ef",
        accent2: "#5b89b4",
        motif: "moon" as const,
        external: {
          marketplace: "inprnt" as const,
          label: "Gallery Edition on INPRNT",
          url: "https://www.inprnt.com/",
        },
      },
      {
        slug: "frost-monolith-iv",
        title: "Frost Monolith IV",
        description:
          "Minimal brutalist glacier obelisk framed in silver frost lines.",
        themes: ["winter", "dystopian"],
        bg1: "#0b0f14",
        bg2: "#16202b",
        accent: "#8fb8d6",
        accent2: "#dbe9f4",
        motif: "monolith" as const,
        external: {
          marketplace: "redbubble" as const,
          label: "Apparel & Cases on Redbubble",
          url: "https://www.redbubble.com/",
        },
      },
      {
        slug: "october-cinder-leaf",
        title: "October Cinder Leaf",
        description:
          "Burnt sienna foliage silhouetted against a low copper harvest sun.",
        themes: ["fall"],
        bg1: "#1a0e0a",
        bg2: "#331a10",
        accent: "#d97236",
        accent2: "#f0b46e",
        motif: "leaves" as const,
        external: {
          marketplace: "inprnt" as const,
          label: "Framed Print on INPRNT",
          url: "https://www.inprnt.com/",
        },
      },
      {
        slug: "amber-hollow-dusk",
        title: "Amber Hollow Dusk",
        description:
          "Autumn fog settling over dark timber hills at dusk.",
        themes: ["fall", "unthemed"],
        bg1: "#16100c",
        bg2: "#2c1d13",
        accent: "#c96b3c",
        accent2: "#e8b47c",
        motif: "waves" as const,
        external: null,
      },
      {
        slug: "sector-nine-spire",
        title: "Sector Nine Spire",
        description:
          "Rain-slick megastructure illuminated by ultraviolet beacon bands.",
        themes: ["dystopian"],
        bg1: "#100a18",
        bg2: "#1f1230",
        accent: "#b278e8",
        accent2: "#5ce1e6",
        motif: "tower" as const,
        external: {
          marketplace: "redbubble" as const,
          label: "Desk Mats on Redbubble",
          url: "https://www.redbubble.com/",
        },
      },
      {
        slug: "astral-sigil-blade",
        title: "Astral Sigil Blade",
        description:
          "Gilded compass star etched on blackened steel for tabletop and wall display.",
        themes: ["fantasy"],
        bg1: "#120f0a",
        bg2: "#261d12",
        accent: "#e2b24e",
        accent2: "#f5deb3",
        motif: "crown" as const,
        external: {
          marketplace: "society6" as const,
          label: "Tapestry on Society6",
          url: "https://society6.com/",
        },
      },
      {
        slug: "civic-columns-study",
        title: "Civic Columns Study",
        description:
          "High-contrast editorial woodblock study examining modern American institutions.",
        themes: ["us-politics"],
        bg1: "#140d0e",
        bg2: "#291418",
        accent: "#d95757",
        accent2: "#efe6d5",
        motif: "capitol" as const,
        external: null,
      },
      {
        slug: "vernal-night-bloom",
        title: "Vernal Night Bloom",
        description:
          "Early spring petals opening in damp midnight slate.",
        themes: ["spring", "unthemed"],
        bg1: "#0c1510",
        bg2: "#182b20",
        accent: "#7fb38a",
        accent2: "#d8e6c3",
        motif: "bloom" as const,
        external: null,
      },
      {
        slug: "solstice-ember-tide",
        title: "Solstice Ember Tide",
        description:
          "Late August heat haze suspended over blackened basalt swells.",
        themes: ["summer"],
        bg1: "#1a110a",
        bg2: "#331e0e",
        accent: "#e59a47",
        accent2: "#f4d38c",
        motif: "waves" as const,
        external: null,
      },
    ];

    const insertedArtworks: Array<{ id: string; slug: string; primaryTheme: string }> = [];

    for (const piece of demoPieces) {
      const masterBuffer = await generateDemoArtBuffer(piece);
      const processed = await processUploadedArtwork(masterBuffer);
      const masterKey = `masters/${piece.slug}.png`;
      const previewKey = `previews/${piece.slug}.webp`;

      await putObject("masters", masterKey, masterBuffer);
      await putObject("public", previewKey, processed.previewBuffer);

      const [inserted] = await db
        .insert(artworks)
        .values({
          slug: piece.slug,
          title: piece.title,
          description: piece.description,
          masterStorageKey: masterKey,
          previewStorageKey: previewKey,
          widthPx: processed.widthPx,
          heightPx: processed.heightPx,
          hasAlpha: processed.hasAlpha,
          status: "published",
          publishedAt: new Date(),
        })
        .returning();

      insertedArtworks.push({
        id: inserted.id,
        slug: piece.slug,
        primaryTheme: piece.themes[0],
      });

      for (const themeSlug of piece.themes) {
        const theme = themeBySlug.get(themeSlug);
        if (!theme) continue;
        await db
          .insert(artworkThemes)
          .values({
            artworkId: inserted.id,
            themeId: theme.id,
            tagSource: "manual",
          })
          .onConflictDoNothing();
      }

      for (const tpl of allTemplates) {
        await db
          .insert(artworkProducts)
          .values({
            artworkId: inserted.id,
            productTemplateId: tpl.id,
            mockupStatus: "ready",
            isEnabled: true,
          })
          .onConflictDoNothing();
      }

      if (piece.external) {
        await db.insert(externalListings).values({
          artworkId: inserted.id,
          marketplace: piece.external.marketplace,
          label: piece.external.label,
          externalUrl: piece.external.url,
          isActive: true,
        });
      }
    }

    // Seed lightweight sample analytics over the last 6 days so weekly digest has live numbers
    const now = Date.now();
    const sampleEvents: Array<{
      eventType: "artwork_view" | "external_click" | "add_to_cart";
      artworkId: string;
      themeSlug: string;
      sessionHash: string;
      createdAt: Date;
    }> = [];

    for (const item of insertedArtworks) {
      const viewCount =
        item.primaryTheme === "winter"
          ? 34
          : item.primaryTheme === "dystopian"
            ? 28
            : item.primaryTheme === "fall"
              ? 18
              : 12;
      for (let i = 0; i < viewCount; i++) {
        sampleEvents.push({
          eventType: "artwork_view",
          artworkId: item.id,
          themeSlug: item.primaryTheme,
          sessionHash: `seed-${item.slug}-${i}`,
          createdAt: new Date(now - (i % 6) * 24 * 60 * 60 * 1000),
        });
      }
      if (item.primaryTheme === "dystopian" || item.primaryTheme === "winter") {
        for (let j = 0; j < 6; j++) {
          sampleEvents.push({
            eventType: "external_click",
            artworkId: item.id,
            themeSlug: item.primaryTheme,
            sessionHash: `seed-ext-${item.slug}-${j}`,
            createdAt: new Date(now - (j % 5) * 24 * 60 * 60 * 1000),
          });
        }
      }
    }

    if (sampleEvents.length > 0) {
      await db.insert(analyticsEvents).values(sampleEvents);
    }
  }

  bootstrapComplete = true;
}

export async function getThemeBySlug(db: SeikoDb, slug: string) {
  const rows = await db
    .select()
    .from(themes)
    .where(eq(themes.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}
