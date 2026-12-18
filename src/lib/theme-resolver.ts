export type ThemeRecord = {
  id: string;
  slug: string;
  name: string;
  themeType: "seasonal" | "topical" | "evergreen";
  description: string;
  accentHex: string;
};

export type MerchandisingRuleRecord = {
  id: string;
  themeId: string;
  label: string;
  ruleType: "calendar_window" | "manual_override" | "external_signal";
  priority: number;
  startMonthDay: string | null;
  endMonthDay: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  boostWeight: number;
  isActive: boolean;
  sourceMetadata: Record<string, unknown> | null;
};

export type ResolvableArtwork = {
  id: string;
  slug: string;
  title: string;
  description: string;
  previewStorageKey: string;
  widthPx: number;
  heightPx: number;
  hasAlpha: boolean;
  status: "draft" | "published" | "archived";
  createdAt: Date;
  publishedAt: Date | null;
  themeSlugs: string[];
};

export type ActiveThemeResolution = {
  theme: ThemeRecord;
  ruleId: string | null;
  ruleType: "manual_override" | "external_signal" | "calendar_window" | "evergreen";
  reason: string;
  score: number;
};

export type StorefrontResolution = {
  asOfIso: string;
  primaryTheme: ActiveThemeResolution | null;
  activeThemes: ActiveThemeResolution[];
  featuredArtworks: Array<
    ResolvableArtwork & {
      matchedThemeSlug: string;
      matchScore: number;
    }
  >;
  evergreenFallbackUsed: boolean;
};

const RULE_TIER_SCORE: Record<ActiveThemeResolution["ruleType"], number> = {
  manual_override: 100_000,
  external_signal: 50_000,
  calendar_window: 10_000,
  evergreen: 1_000,
};

function parseMonthDay(mmdd: string): number | null {
  const match = /^(\d{2})-(\d{2})$/.exec(mmdd.trim());
  if (!match) return null;
  const month = Number(match[1]);
  const day = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return month * 100 + day;
}

export function isMonthDayInWindow(
  date: Date,
  startMonthDay: string,
  endMonthDay: string
): boolean {
  const start = parseMonthDay(startMonthDay);
  const end = parseMonthDay(endMonthDay);
  if (start === null || end === null) return false;

  const current = (date.getUTCMonth() + 1) * 100 + date.getUTCDate();

  if (start <= end) {
    return current >= start && current <= end;
  }
  // Year-wrapping window (for example 12-01 through 02-28)
  return current >= start || current <= end;
}

export function isRuleActiveOnDate(
  rule: MerchandisingRuleRecord,
  asOfDate: Date
): boolean {
  if (!rule.isActive) return false;

  if (rule.startsAt && asOfDate.getTime() < rule.startsAt.getTime()) {
    return false;
  }
  if (rule.endsAt && asOfDate.getTime() > rule.endsAt.getTime()) {
    return false;
  }

  if (rule.ruleType === "calendar_window") {
    if (!rule.startMonthDay || !rule.endMonthDay) return false;
    return isMonthDayInWindow(asOfDate, rule.startMonthDay, rule.endMonthDay);
  }

  return true;
}

export function daysUntilMonthDay(fromDate: Date, targetMonthDay: string): number | null {
  const parsed = parseMonthDay(targetMonthDay);
  if (parsed === null) return null;
  const targetMonth = Math.floor(parsed / 100);
  const targetDay = parsed % 100;

  const year = fromDate.getUTCFullYear();
  const baseUtc = Date.UTC(
    year,
    fromDate.getUTCMonth(),
    fromDate.getUTCDate()
  );
  let candidate = Date.UTC(year, targetMonth - 1, targetDay);
  if (candidate < baseUtc) {
    candidate = Date.UTC(year + 1, targetMonth - 1, targetDay);
  }
  return Math.round((candidate - baseUtc) / (1000 * 60 * 60 * 24));
}

export function resolveStorefront(params: {
  asOfDate: Date;
  themes: ThemeRecord[];
  rules: MerchandisingRuleRecord[];
  artworks: ResolvableArtwork[];
  minFeaturedCount?: number;
}): StorefrontResolution {
  const { asOfDate, themes, rules, artworks, minFeaturedCount = 8 } = params;
  const themeById = new Map(themes.map((t) => [t.id, t]));
  const published = artworks.filter((a) => a.status === "published");

  const activeByThemeId = new Map<string, ActiveThemeResolution>();

  for (const rule of rules) {
    if (!isRuleActiveOnDate(rule, asOfDate)) continue;
    const theme = themeById.get(rule.themeId);
    if (!theme) continue;

    const score =
      RULE_TIER_SCORE[rule.ruleType] + rule.priority * 100 + rule.boostWeight;

    const reason =
      rule.ruleType === "manual_override"
        ? `Pinned override: ${rule.label}`
        : rule.ruleType === "external_signal"
          ? `Trend signal: ${rule.label}`
          : `Seasonal schedule: ${rule.label}`;

    const existing = activeByThemeId.get(theme.id);
    if (!existing || score > existing.score) {
      activeByThemeId.set(theme.id, {
        theme,
        ruleId: rule.id,
        ruleType: rule.ruleType,
        reason,
        score,
      });
    }
  }

  const activeThemes = Array.from(activeByThemeId.values()).sort(
    (a, b) => b.score - a.score || a.theme.name.localeCompare(b.theme.name)
  );

  // Add evergreen themes as fallback context if none are active
  const evergreenThemes = themes.filter((t) => t.themeType === "evergreen");
  if (activeThemes.length === 0) {
    for (const theme of evergreenThemes) {
      activeThemes.push({
        theme,
        ruleId: null,
        ruleType: "evergreen",
        reason: "Evergreen collection",
        score: RULE_TIER_SCORE.evergreen,
      });
    }
  }

  const activeScoreBySlug = new Map(
    activeThemes.map((entry) => [entry.theme.slug, entry.score])
  );

  const matched: StorefrontResolution["featuredArtworks"] = [];
  const unmatched: ResolvableArtwork[] = [];

  for (const artwork of published) {
    let bestScore = -1;
    let bestSlug = "";

    for (const slug of artwork.themeSlugs) {
      const score = activeScoreBySlug.get(slug);
      if (score !== undefined && score > bestScore) {
        bestScore = score;
        bestSlug = slug;
      }
    }

    if (bestScore >= 0) {
      matched.push({
        ...artwork,
        matchedThemeSlug: bestSlug,
        matchScore: bestScore,
      });
    } else {
      unmatched.push(artwork);
    }
  }

  matched.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    const aTime = (a.publishedAt ?? a.createdAt).getTime();
    const bTime = (b.publishedAt ?? b.createdAt).getTime();
    return bTime - aTime;
  });

  let evergreenFallbackUsed = false;
  if (matched.length < minFeaturedCount && unmatched.length > 0) {
    const evergreenSlugs = new Set(evergreenThemes.map((t) => t.slug));
    unmatched.sort((a, b) => {
      const aEvergreen = a.themeSlugs.some((s) => evergreenSlugs.has(s)) ? 1 : 0;
      const bEvergreen = b.themeSlugs.some((s) => evergreenSlugs.has(s)) ? 1 : 0;
      if (bEvergreen !== aEvergreen) return bEvergreen - aEvergreen;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    const needed = minFeaturedCount - matched.length;
    for (const art of unmatched.slice(0, needed)) {
      evergreenFallbackUsed = true;
      matched.push({
        ...art,
        matchedThemeSlug: art.themeSlugs[0] ?? "unthemed",
        matchScore: RULE_TIER_SCORE.evergreen - 1,
      });
    }
  }

  return {
    asOfIso: asOfDate.toISOString(),
    primaryTheme: activeThemes[0] ?? null,
    activeThemes,
    featuredArtworks: matched,
    evergreenFallbackUsed,
  };
}
