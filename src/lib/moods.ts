export type ThemeMoodSlug =
  | "winter"
  | "spring"
  | "summer"
  | "fall"
  | "us-politics"
  | "dystopian"
  | "fantasy"
  | "unthemed";

export type BaseMoodId =
  | "daylight-gallery"
  | "warm-linen"
  | "dark-obsidian";

export type ConcreteMoodId = BaseMoodId | ThemeMoodSlug;
export type MoodSelection = "auto" | ConcreteMoodId;
export type AbVariant = "editorial" | "grid" | "spotlight";

export type StorefrontConfig = {
  mood: MoodSelection;
  abVariant: AbVariant;
  asOfDateOverride: string; // "" means live date, or YYYY-MM-DD
  pinThemeSlug: string; // "" means no manual pin override
  filterThemeSlug: string; // "all" or a theme slug
  showMockPaymentsBadge: boolean;
  showCardThemeTags: boolean;
  showThemeFilterPills: boolean;
};

export const DEFAULT_STOREFRONT_CONFIG: StorefrontConfig = {
  mood: "auto",
  abVariant: "editorial",
  asOfDateOverride: "",
  pinThemeSlug: "",
  filterThemeSlug: "all",
  showMockPaymentsBadge: false,
  showCardThemeTags: false,
  showThemeFilterPills: false,
};

export type MoodDefinition = {
  id: ConcreteMoodId;
  name: string;
  shortLabel: string;
  category: "base" | "seasonal" | "thematic";
  isDark: boolean;
  description: string;
  matchedThemeSlug?: ThemeMoodSlug;
  backdropFile?: string; // relative filename in /moods/ (or ./moods/ on Pages)
  swatches: [string, string, string]; // [canvas, surface, accent]
  tokens: {
    bgCanvas: string;
    bgSurface: string;
    bgSurfaceAlt: string;
    bgSurfaceHover: string;
    bgHeader: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    accent: string;
    accentHover: string;
    accentSoft: string;
    accentContrast: string;
    borderSubtle: string;
    borderStrong: string;
    btnPrimaryBg: string;
    btnPrimaryText: string;
    btnPrimaryHover: string;
    heroGlow1: string;
    heroGlow2: string;
    heroScrim: string;
    cardGradient: string;
    cardShadow: string;
    badgeBg: string;
    badgeText: string;
  };
};

export const MOOD_DEFINITIONS: Record<ConcreteMoodId, MoodDefinition> = {
  "daylight-gallery": {
    id: "daylight-gallery",
    name: "Daylight Gallery",
    shortLabel: "Daylight",
    category: "base",
    isDark: false,
    description:
      "Bright sunlit alabaster walls, soft warm shadows, and effortless readability.",
    backdropFile: "evergreen-bg.webp",
    swatches: ["#faf8f5", "#ffffff", "#b86b35"],
    tokens: {
      bgCanvas: "#faf8f5",
      bgSurface: "#ffffff",
      bgSurfaceAlt: "#f3efe8",
      bgSurfaceHover: "#ece6dc",
      bgHeader: "rgba(250, 248, 245, 0.88)",
      textPrimary: "#231f1b",
      textSecondary: "#4e463e",
      textMuted: "#6f665c",
      accent: "#b86b35",
      accentHover: "#9e5826",
      accentSoft: "rgba(184, 107, 53, 0.12)",
      accentContrast: "#ffffff",
      borderSubtle: "rgba(35, 31, 27, 0.09)",
      borderStrong: "rgba(35, 31, 27, 0.2)",
      btnPrimaryBg: "#28231e",
      btnPrimaryText: "#faf8f5",
      btnPrimaryHover: "#3d352e",
      heroGlow1: "rgba(218, 162, 112, 0.16)",
      heroGlow2: "rgba(160, 184, 198, 0.14)",
      heroScrim:
        "linear-gradient(105deg, rgba(250,248,245,0.92) 0%, rgba(250,248,245,0.78) 55%, rgba(250,248,245,0.52) 100%)",
      cardGradient: "linear-gradient(180deg, #ffffff 0%, #fbf9f6 100%)",
      cardShadow:
        "0 1px 2px rgba(35, 31, 27, 0.04), 0 10px 28px rgba(35, 31, 27, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.8)",
      badgeBg: "rgba(255, 255, 255, 0.88)",
      badgeText: "#2c2621",
    },
  },
  "warm-linen": {
    id: "warm-linen",
    name: "Warm Linen Studio",
    shortLabel: "Warm Linen",
    category: "base",
    isDark: false,
    description:
      "Soft oatmeal paper tones, terracotta warmth, and bookbinder craft.",
    backdropFile: "fall-bg.webp",
    swatches: ["#f4eee4", "#fdfaf4", "#b45f3a"],
    tokens: {
      bgCanvas: "#f4eee4",
      bgSurface: "#fdfaf4",
      bgSurfaceAlt: "#ece3d5",
      bgSurfaceHover: "#e4d8c6",
      bgHeader: "rgba(244, 238, 228, 0.88)",
      textPrimary: "#2b231b",
      textSecondary: "#54473a",
      textMuted: "#736354",
      accent: "#b45f3a",
      accentHover: "#994c2b",
      accentSoft: "rgba(180, 95, 58, 0.13)",
      accentContrast: "#fffaf5",
      borderSubtle: "rgba(43, 35, 27, 0.1)",
      borderStrong: "rgba(43, 35, 27, 0.22)",
      btnPrimaryBg: "#33281f",
      btnPrimaryText: "#fdfaf4",
      btnPrimaryHover: "#48392c",
      heroGlow1: "rgba(204, 134, 86, 0.18)",
      heroGlow2: "rgba(155, 175, 145, 0.13)",
      heroScrim:
        "linear-gradient(105deg, rgba(244,238,228,0.92) 0%, rgba(244,238,228,0.78) 55%, rgba(244,238,228,0.52) 100%)",
      cardGradient: "linear-gradient(180deg, #fffdf9 0%, #f9f4eb 100%)",
      cardShadow:
        "0 1px 2px rgba(43, 35, 27, 0.05), 0 10px 28px rgba(43, 35, 27, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.85)",
      badgeBg: "rgba(253, 250, 244, 0.9)",
      badgeText: "#362b21",
    },
  },
  "dark-obsidian": {
    id: "dark-obsidian",
    name: "Midnight Obsidian",
    shortLabel: "Dark",
    category: "base",
    isDark: true,
    description:
      "Refined nocturnal gallery dark mode with lifted slate cards and warm amber accents.",
    swatches: ["#101116", "#181a22", "#e4a862"],
    tokens: {
      bgCanvas: "#101116",
      bgSurface: "#181a22",
      bgSurfaceAlt: "#20232e",
      bgSurfaceHover: "#282c3a",
      bgHeader: "rgba(16, 17, 22, 0.88)",
      textPrimary: "#f7f3ec",
      textSecondary: "#d2cabe",
      textMuted: "#a89f93",
      accent: "#e4a862",
      accentHover: "#efb978",
      accentSoft: "rgba(228, 168, 98, 0.16)",
      accentContrast: "#14120f",
      borderSubtle: "rgba(255, 255, 255, 0.1)",
      borderStrong: "rgba(255, 255, 255, 0.22)",
      btnPrimaryBg: "#f5efe6",
      btnPrimaryText: "#141419",
      btnPrimaryHover: "#e8dfd2",
      heroGlow1: "rgba(228, 168, 98, 0.14)",
      heroGlow2: "rgba(124, 166, 201, 0.1)",
      heroScrim:
        "linear-gradient(105deg, rgba(16,17,22,0.92) 0%, rgba(16,17,22,0.78) 55%, rgba(16,17,22,0.58) 100%)",
      cardGradient: "linear-gradient(180deg, #1d1f29 0%, #15171f 100%)",
      cardShadow:
        "0 1px 2px rgba(0, 0, 0, 0.35), 0 14px 36px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
      badgeBg: "rgba(16, 17, 22, 0.82)",
      badgeText: "#f5efe6",
    },
  },
  winter: {
    id: "winter",
    name: "Winter Solstice",
    shortLabel: "Winter",
    category: "seasonal",
    isDark: false,
    matchedThemeSlug: "winter",
    backdropFile: "winter-bg.webp",
    description:
      "Crisp morning snow porcelain, soft glacier blues, and calm frost daylight.",
    swatches: ["#f1f6fb", "#ffffff", "#3a6e9c"],
    tokens: {
      bgCanvas: "#f1f6fb",
      bgSurface: "#ffffff",
      bgSurfaceAlt: "#e6eff8",
      bgSurfaceHover: "#dae7f3",
      bgHeader: "rgba(241, 246, 251, 0.88)",
      textPrimary: "#162638",
      textSecondary: "#3d536b",
      textMuted: "#5b7188",
      accent: "#3a6e9c",
      accentHover: "#2c5880",
      accentSoft: "rgba(58, 110, 156, 0.12)",
      accentContrast: "#ffffff",
      borderSubtle: "rgba(22, 38, 56, 0.09)",
      borderStrong: "rgba(22, 38, 56, 0.2)",
      btnPrimaryBg: "#1e3752",
      btnPrimaryText: "#f5f9fd",
      btnPrimaryHover: "#2b4a6c",
      heroGlow1: "rgba(124, 174, 218, 0.22)",
      heroGlow2: "rgba(182, 208, 232, 0.2)",
      heroScrim:
        "linear-gradient(105deg, rgba(241,246,251,0.9) 0%, rgba(241,246,251,0.74) 52%, rgba(241,246,251,0.42) 100%)",
      cardGradient: "linear-gradient(180deg, #ffffff 0%, #f7fafd 100%)",
      cardShadow:
        "0 1px 2px rgba(22, 38, 56, 0.04), 0 12px 30px rgba(32, 62, 92, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
      badgeBg: "rgba(255, 255, 255, 0.9)",
      badgeText: "#1b334c",
    },
  },
  spring: {
    id: "spring",
    name: "Spring Botanical",
    shortLabel: "Spring",
    category: "seasonal",
    isDark: false,
    matchedThemeSlug: "spring",
    backdropFile: "spring-bg.webp",
    description:
      "Dewy sage cream, soft meadow greens, and fresh morning light.",
    swatches: ["#f2f7f2", "#ffffff", "#3c7c57"],
    tokens: {
      bgCanvas: "#f2f7f2",
      bgSurface: "#ffffff",
      bgSurfaceAlt: "#e6f0e7",
      bgSurfaceHover: "#d9e8db",
      bgHeader: "rgba(242, 247, 242, 0.88)",
      textPrimary: "#1a2e22",
      textSecondary: "#3f5b4a",
      textMuted: "#5c7867",
      accent: "#3c7c57",
      accentHover: "#2f6445",
      accentSoft: "rgba(60, 124, 87, 0.13)",
      accentContrast: "#ffffff",
      borderSubtle: "rgba(26, 46, 34, 0.09)",
      borderStrong: "rgba(26, 46, 34, 0.2)",
      btnPrimaryBg: "#21422e",
      btnPrimaryText: "#f4faf5",
      btnPrimaryHover: "#2e593f",
      heroGlow1: "rgba(127, 179, 138, 0.22)",
      heroGlow2: "rgba(222, 189, 198, 0.16)",
      heroScrim:
        "linear-gradient(105deg, rgba(242,247,242,0.9) 0%, rgba(242,247,242,0.74) 52%, rgba(242,247,242,0.42) 100%)",
      cardGradient: "linear-gradient(180deg, #ffffff 0%, #f7fbf7 100%)",
      cardShadow:
        "0 1px 2px rgba(26, 46, 34, 0.04), 0 12px 30px rgba(36, 74, 52, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
      badgeBg: "rgba(255, 255, 255, 0.9)",
      badgeText: "#1f3d2b",
    },
  },
  summer: {
    id: "summer",
    name: "Summer Sunlit",
    shortLabel: "Summer",
    category: "seasonal",
    isDark: false,
    matchedThemeSlug: "summer",
    backdropFile: "summer-bg.webp",
    description:
      "Sun-washed warm sand, golden hour apricot glow, and breezy coastal light.",
    swatches: ["#fbf5ec", "#ffffff", "#c86d28"],
    tokens: {
      bgCanvas: "#fbf5ec",
      bgSurface: "#ffffff",
      bgSurfaceAlt: "#f3e8d7",
      bgSurfaceHover: "#eadbc4",
      bgHeader: "rgba(251, 245, 236, 0.88)",
      textPrimary: "#2b2015",
      textSecondary: "#5d4834",
      textMuted: "#7a644e",
      accent: "#c86d28",
      accentHover: "#ab591c",
      accentSoft: "rgba(200, 109, 40, 0.13)",
      accentContrast: "#ffffff",
      borderSubtle: "rgba(43, 32, 21, 0.09)",
      borderStrong: "rgba(43, 32, 21, 0.21)",
      btnPrimaryBg: "#3b2919",
      btnPrimaryText: "#fdf8f0",
      btnPrimaryHover: "#523a24",
      heroGlow1: "rgba(235, 168, 88, 0.24)",
      heroGlow2: "rgba(130, 192, 210, 0.15)",
      heroScrim:
        "linear-gradient(105deg, rgba(251,245,236,0.9) 0%, rgba(251,245,236,0.74) 52%, rgba(251,245,236,0.4) 100%)",
      cardGradient: "linear-gradient(180deg, #ffffff 0%, #fdf9f2 100%)",
      cardShadow:
        "0 1px 2px rgba(43, 32, 21, 0.04), 0 12px 30px rgba(105, 68, 28, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
      badgeBg: "rgba(255, 255, 255, 0.9)",
      badgeText: "#3a2818",
    },
  },
  fall: {
    id: "fall",
    name: "Autumn Harvest",
    shortLabel: "Fall",
    category: "seasonal",
    isDark: false,
    matchedThemeSlug: "fall",
    backdropFile: "fall-bg.webp",
    description:
      "Warm cider parchment, burnt sienna foliage, and inviting October softness.",
    swatches: ["#f7efe6", "#fffcf8", "#b54f25"],
    tokens: {
      bgCanvas: "#f7efe6",
      bgSurface: "#fffcf8",
      bgSurfaceAlt: "#eee1d3",
      bgSurfaceHover: "#e4d3c1",
      bgHeader: "rgba(247, 239, 230, 0.88)",
      textPrimary: "#2b1c14",
      textSecondary: "#5b4133",
      textMuted: "#7a5e4f",
      accent: "#b54f25",
      accentHover: "#973e19",
      accentSoft: "rgba(181, 79, 37, 0.13)",
      accentContrast: "#ffffff",
      borderSubtle: "rgba(43, 28, 20, 0.1)",
      borderStrong: "rgba(43, 28, 20, 0.22)",
      btnPrimaryBg: "#3d2417",
      btnPrimaryText: "#fdf8f2",
      btnPrimaryHover: "#543220",
      heroGlow1: "rgba(212, 114, 62, 0.2)",
      heroGlow2: "rgba(232, 180, 108, 0.18)",
      heroScrim:
        "linear-gradient(105deg, rgba(247,239,230,0.9) 0%, rgba(247,239,230,0.75) 52%, rgba(247,239,230,0.42) 100%)",
      cardGradient: "linear-gradient(180deg, #fffdf9 0%, #faf3ea 100%)",
      cardShadow:
        "0 1px 2px rgba(43, 28, 20, 0.05), 0 12px 30px rgba(92, 48, 24, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.88)",
      badgeBg: "rgba(255, 252, 248, 0.9)",
      badgeText: "#3a2216",
    },
  },
  "us-politics": {
    id: "us-politics",
    name: "Civic Press",
    shortLabel: "US Politics",
    category: "thematic",
    isDark: false,
    matchedThemeSlug: "us-politics",
    backdropFile: "us-politics-bg.webp",
    description:
      "Archival broadsheet ivory, deep civic navy ink, and crisp crimson print accents.",
    swatches: ["#f6f4ef", "#ffffff", "#b23636"],
    tokens: {
      bgCanvas: "#f6f4ef",
      bgSurface: "#ffffff",
      bgSurfaceAlt: "#eae7df",
      bgSurfaceHover: "#dfdbd0",
      bgHeader: "rgba(246, 244, 239, 0.9)",
      textPrimary: "#182235",
      textSecondary: "#404d63",
      textMuted: "#606e84",
      accent: "#b23636",
      accentHover: "#942828",
      accentSoft: "rgba(178, 54, 54, 0.11)",
      accentContrast: "#ffffff",
      borderSubtle: "rgba(24, 34, 53, 0.1)",
      borderStrong: "rgba(24, 34, 53, 0.24)",
      btnPrimaryBg: "#1b2b47",
      btnPrimaryText: "#f8f7f3",
      btnPrimaryHover: "#283e63",
      heroGlow1: "rgba(178, 54, 54, 0.11)",
      heroGlow2: "rgba(56, 86, 138, 0.14)",
      heroScrim:
        "linear-gradient(105deg, rgba(246,244,239,0.92) 0%, rgba(246,244,239,0.78) 54%, rgba(246,244,239,0.48) 100%)",
      cardGradient: "linear-gradient(180deg, #ffffff 0%, #f9f8f4 100%)",
      cardShadow:
        "0 1px 2px rgba(24, 34, 53, 0.05), 0 12px 28px rgba(24, 34, 53, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
      badgeBg: "rgba(255, 255, 255, 0.92)",
      badgeText: "#1b2b47",
    },
  },
  dystopian: {
    id: "dystopian",
    name: "Neon Twilight",
    shortLabel: "Dystopian",
    category: "thematic",
    isDark: true,
    matchedThemeSlug: "dystopian",
    backdropFile: "dystopian-bg.webp",
    description:
      "Softened twilight indigo dusk with muted violet fog and luminous cyan highlights.",
    swatches: ["#181526", "#231e36", "#c084fc"],
    tokens: {
      bgCanvas: "#181526",
      bgSurface: "#221e35",
      bgSurfaceAlt: "#2b2642",
      bgSurfaceHover: "#352f50",
      bgHeader: "rgba(24, 21, 38, 0.88)",
      textPrimary: "#f4f0fb",
      textSecondary: "#d2c8e6",
      textMuted: "#a89cc2",
      accent: "#c084fc",
      accentHover: "#d1a3ff",
      accentSoft: "rgba(192, 132, 252, 0.17)",
      accentContrast: "#161124",
      borderSubtle: "rgba(225, 210, 255, 0.12)",
      borderStrong: "rgba(225, 210, 255, 0.25)",
      btnPrimaryBg: "#e9ddff",
      btnPrimaryText: "#1a152b",
      btnPrimaryHover: "#d9c6ff",
      heroGlow1: "rgba(192, 132, 252, 0.2)",
      heroGlow2: "rgba(56, 189, 248, 0.15)",
      heroScrim:
        "linear-gradient(105deg, rgba(24,21,38,0.88) 0%, rgba(24,21,38,0.72) 55%, rgba(24,21,38,0.45) 100%)",
      cardGradient: "linear-gradient(180deg, #27223d 0%, #1d192e 100%)",
      cardShadow:
        "0 1px 2px rgba(8, 5, 18, 0.4), 0 14px 36px rgba(10, 6, 24, 0.5), inset 0 1px 0 rgba(230, 215, 255, 0.09)",
      badgeBg: "rgba(24, 21, 38, 0.82)",
      badgeText: "#f0e8ff",
    },
  },
  fantasy: {
    id: "fantasy",
    name: "Arcane Parchment",
    shortLabel: "Fantasy",
    category: "thematic",
    isDark: false,
    matchedThemeSlug: "fantasy",
    backdropFile: "fantasy-bg.webp",
    description:
      "Illuminated antique vellum, warm gilded brass accents, and storybook charm.",
    swatches: ["#f5efe0", "#fdfaf1", "#a67520"],
    tokens: {
      bgCanvas: "#f5efe0",
      bgSurface: "#fdfaf1",
      bgSurfaceAlt: "#ebe2cc",
      bgSurfaceHover: "#e2d5b9",
      bgHeader: "rgba(245, 239, 224, 0.88)",
      textPrimary: "#271e14",
      textSecondary: "#544330",
      textMuted: "#736049",
      accent: "#a67520",
      accentHover: "#8a5f16",
      accentSoft: "rgba(166, 117, 32, 0.14)",
      accentContrast: "#ffffff",
      borderSubtle: "rgba(56, 42, 22, 0.11)",
      borderStrong: "rgba(56, 42, 22, 0.24)",
      btnPrimaryBg: "#312416",
      btnPrimaryText: "#fdf9ee",
      btnPrimaryHover: "#463522",
      heroGlow1: "rgba(214, 166, 74, 0.22)",
      heroGlow2: "rgba(128, 166, 138, 0.14)",
      heroScrim:
        "linear-gradient(105deg, rgba(245,239,224,0.9) 0%, rgba(245,239,224,0.75) 54%, rgba(245,239,224,0.44) 100%)",
      cardGradient: "linear-gradient(180deg, #fffdf7 0%, #f8f2e2 100%)",
      cardShadow:
        "0 1px 2px rgba(42, 31, 16, 0.05), 0 12px 30px rgba(72, 54, 24, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
      badgeBg: "rgba(253, 250, 241, 0.9)",
      badgeText: "#362717",
    },
  },
  unthemed: {
    id: "unthemed",
    name: "Evergreen Atelier",
    shortLabel: "Evergreen",
    category: "thematic",
    isDark: false,
    matchedThemeSlug: "unthemed",
    backdropFile: "evergreen-bg.webp",
    description:
      "Calm gallery stone mist, sunlit plaster softness, and muted olive-graphite ink.",
    swatches: ["#f3f4f0", "#ffffff", "#556851"],
    tokens: {
      bgCanvas: "#f3f4f0",
      bgSurface: "#ffffff",
      bgSurfaceAlt: "#e8eae3",
      bgSurfaceHover: "#dce0d5",
      bgHeader: "rgba(243, 244, 240, 0.88)",
      textPrimary: "#20231e",
      textSecondary: "#4a5046",
      textMuted: "#686f64",
      accent: "#556851",
      accentHover: "#435340",
      accentSoft: "rgba(85, 104, 81, 0.13)",
      accentContrast: "#ffffff",
      borderSubtle: "rgba(32, 35, 30, 0.09)",
      borderStrong: "rgba(32, 35, 30, 0.2)",
      btnPrimaryBg: "#282e26",
      btnPrimaryText: "#f6f7f4",
      btnPrimaryHover: "#3a4237",
      heroGlow1: "rgba(138, 158, 130, 0.18)",
      heroGlow2: "rgba(196, 186, 168, 0.16)",
      heroScrim:
        "linear-gradient(105deg, rgba(243,244,240,0.92) 0%, rgba(243,244,240,0.78) 54%, rgba(243,244,240,0.48) 100%)",
      cardGradient: "linear-gradient(180deg, #ffffff 0%, #f8f9f6 100%)",
      cardShadow:
        "0 1px 2px rgba(32, 35, 30, 0.04), 0 12px 28px rgba(32, 35, 30, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
      badgeBg: "rgba(255, 255, 255, 0.9)",
      badgeText: "#282e26",
    },
  },
};

export const MOOD_LIST: MoodDefinition[] = [
  MOOD_DEFINITIONS["daylight-gallery"],
  MOOD_DEFINITIONS["warm-linen"],
  MOOD_DEFINITIONS["dark-obsidian"],
  MOOD_DEFINITIONS.winter,
  MOOD_DEFINITIONS.spring,
  MOOD_DEFINITIONS.summer,
  MOOD_DEFINITIONS.fall,
  MOOD_DEFINITIONS["us-politics"],
  MOOD_DEFINITIONS.dystopian,
  MOOD_DEFINITIONS.fantasy,
  MOOD_DEFINITIONS.unthemed,
];

export const VALID_MOOD_SELECTIONS = new Set<string>([
  "auto",
  ...Object.keys(MOOD_DEFINITIONS),
]);

export function resolveMoodDefinition(
  moodSelection: MoodSelection | string | undefined,
  activeThemeSlug?: string | null
): MoodDefinition {
  if (moodSelection && moodSelection !== "auto" && moodSelection in MOOD_DEFINITIONS) {
    return MOOD_DEFINITIONS[moodSelection as ConcreteMoodId];
  }

  if (activeThemeSlug && activeThemeSlug in MOOD_DEFINITIONS) {
    return MOOD_DEFINITIONS[activeThemeSlug as ConcreteMoodId];
  }

  return MOOD_DEFINITIONS["daylight-gallery"];
}

function hexToRgbTriplet(hex: string): string {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `${r} ${g} ${b}`;
}

export function buildMoodCssVars(
  mood: MoodDefinition,
  backdropBasePath = "/moods"
): Record<string, string> {
  const t = mood.tokens;
  return {
    "--bg-canvas": t.bgCanvas,
    "--bg-canvas-rgb": hexToRgbTriplet(t.bgCanvas),
    "--bg-surface": t.bgSurface,
    "--bg-surface-rgb": hexToRgbTriplet(t.bgSurface),
    "--bg-surface-alt": t.bgSurfaceAlt,
    "--bg-surface-alt-rgb": hexToRgbTriplet(t.bgSurfaceAlt),
    "--bg-surface-hover": t.bgSurfaceHover,
    "--bg-surface-hover-rgb": hexToRgbTriplet(t.bgSurfaceHover),
    "--bg-header": t.bgHeader,
    "--text-primary": t.textPrimary,
    "--text-primary-rgb": hexToRgbTriplet(t.textPrimary),
    "--text-secondary": t.textSecondary,
    "--text-secondary-rgb": hexToRgbTriplet(t.textSecondary),
    "--text-muted": t.textMuted,
    "--text-muted-rgb": hexToRgbTriplet(t.textMuted),
    "--accent": t.accent,
    "--accent-rgb": hexToRgbTriplet(t.accent),
    "--accent-hover": t.accentHover,
    "--accent-hover-rgb": hexToRgbTriplet(t.accentHover),
    "--accent-soft": t.accentSoft,
    "--accent-contrast": t.accentContrast,
    "--accent-contrast-rgb": hexToRgbTriplet(t.accentContrast),
    "--border-subtle": t.borderSubtle,
    "--border-strong": t.borderStrong,
    "--btn-primary-bg": t.btnPrimaryBg,
    "--btn-primary-text": t.btnPrimaryText,
    "--btn-primary-hover": t.btnPrimaryHover,
    "--hero-glow-1": t.heroGlow1,
    "--hero-glow-2": t.heroGlow2,
    "--hero-scrim": t.heroScrim,
    "--card-gradient": t.cardGradient,
    "--card-shadow": t.cardShadow,
    "--badge-bg": t.badgeBg,
    "--badge-text": t.badgeText,
    "--hero-backdrop-url": mood.backdropFile
      ? `url("${backdropBasePath}/${mood.backdropFile}")`
      : "none",
  };
}
