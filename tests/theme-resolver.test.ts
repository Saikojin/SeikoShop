import { describe, expect, it } from "vitest";
import {
  daysUntilMonthDay,
  isMonthDayInWindow,
  resolveStorefront,
  type MerchandisingRuleRecord,
  type ResolvableArtwork,
  type ThemeRecord,
} from "@/lib/theme-resolver";

const THEMES: ThemeRecord[] = [
  {
    id: "t-winter",
    slug: "winter",
    name: "Winter",
    themeType: "seasonal",
    description: "",
    accentHex: "#7ca6c9",
  },
  {
    id: "t-fall",
    slug: "fall",
    name: "Fall",
    themeType: "seasonal",
    description: "",
    accentHex: "#c96b3c",
  },
  {
    id: "t-politics",
    slug: "us-politics",
    name: "US Politics",
    themeType: "topical",
    description: "",
    accentHex: "#c85a5a",
  },
  {
    id: "t-evergreen",
    slug: "unthemed",
    name: "Evergreen",
    themeType: "evergreen",
    description: "",
    accentHex: "#a69d90",
  },
];

const BASE_RULES: MerchandisingRuleRecord[] = [
  {
    id: "r-winter",
    themeId: "t-winter",
    label: "Winter Window",
    ruleType: "calendar_window",
    priority: 10,
    startMonthDay: "12-01",
    endMonthDay: "02-28",
    startsAt: null,
    endsAt: null,
    boostWeight: 100,
    isActive: true,
    sourceMetadata: null,
  },
  {
    id: "r-fall",
    themeId: "t-fall",
    label: "Fall Window",
    ruleType: "calendar_window",
    priority: 10,
    startMonthDay: "09-01",
    endMonthDay: "11-30",
    startsAt: null,
    endsAt: null,
    boostWeight: 100,
    isActive: true,
    sourceMetadata: null,
  },
];

const ARTWORKS: ResolvableArtwork[] = [
  {
    id: "a-winter",
    slug: "winter-piece",
    title: "Winter Piece",
    description: "",
    previewStorageKey: "previews/w.webp",
    widthPx: 2000,
    heightPx: 2000,
    hasAlpha: false,
    status: "published",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    publishedAt: new Date("2026-01-01T00:00:00Z"),
    themeSlugs: ["winter"],
  },
  {
    id: "a-fall",
    slug: "fall-piece",
    title: "Fall Piece",
    description: "",
    previewStorageKey: "previews/f.webp",
    widthPx: 2000,
    heightPx: 2000,
    hasAlpha: false,
    status: "published",
    createdAt: new Date("2026-01-02T00:00:00Z"),
    publishedAt: new Date("2026-01-02T00:00:00Z"),
    themeSlugs: ["fall"],
  },
  {
    id: "a-pol",
    slug: "politics-piece",
    title: "Politics Piece",
    description: "",
    previewStorageKey: "previews/p.webp",
    widthPx: 2000,
    heightPx: 2000,
    hasAlpha: false,
    status: "published",
    createdAt: new Date("2026-01-03T00:00:00Z"),
    publishedAt: new Date("2026-01-03T00:00:00Z"),
    themeSlugs: ["us-politics"],
  },
  {
    id: "a-draft",
    slug: "draft-winter",
    title: "Draft Winter",
    description: "",
    previewStorageKey: "previews/d.webp",
    widthPx: 2000,
    heightPx: 2000,
    hasAlpha: false,
    status: "draft",
    createdAt: new Date("2026-01-04T00:00:00Z"),
    publishedAt: null,
    themeSlugs: ["winter"],
  },
];

describe("theme-resolver", () => {
  it("handles year-wrap seasonal windows like December through February", () => {
    expect(isMonthDayInWindow(new Date("2027-01-15T12:00:00Z"), "12-01", "02-28")).toBe(true);
    expect(isMonthDayInWindow(new Date("2026-12-20T12:00:00Z"), "12-01", "02-28")).toBe(true);
    expect(isMonthDayInWindow(new Date("2027-03-01T12:00:00Z"), "12-01", "02-28")).toBe(false);
  });

  it("shows winter art first in January and excludes draft art", () => {
    const result = resolveStorefront({
      asOfDate: new Date("2027-01-15T12:00:00Z"),
      themes: THEMES,
      rules: BASE_RULES,
      artworks: ARTWORKS,
      minFeaturedCount: 1,
    });

    expect(result.primaryTheme?.theme.slug).toBe("winter");
    expect(result.featuredArtworks.map((a) => a.slug)).toEqual(["winter-piece"]);
  });

  it("shows fall art first in October", () => {
    const result = resolveStorefront({
      asOfDate: new Date("2027-10-15T12:00:00Z"),
      themes: THEMES,
      rules: BASE_RULES,
      artworks: ARTWORKS,
      minFeaturedCount: 1,
    });

    expect(result.primaryTheme?.theme.slug).toBe("fall");
    expect(result.featuredArtworks.map((a) => a.slug)).toEqual(["fall-piece"]);
  });

  it("ranks manual override above active seasonal calendar window", () => {
    const overrideRule: MerchandisingRuleRecord = {
      id: "r-override",
      themeId: "t-politics",
      label: "Election Drop",
      ruleType: "manual_override",
      priority: 1,
      startMonthDay: null,
      endMonthDay: null,
      startsAt: null,
      endsAt: null,
      boostWeight: 50,
      isActive: true,
      sourceMetadata: null,
    };

    const result = resolveStorefront({
      asOfDate: new Date("2027-10-15T12:00:00Z"),
      themes: THEMES,
      rules: [...BASE_RULES, overrideRule],
      artworks: ARTWORKS,
      minFeaturedCount: 2,
    });

    expect(result.primaryTheme?.theme.slug).toBe("us-politics");
    expect(result.featuredArtworks[0].slug).toBe("politics-piece");
    expect(result.featuredArtworks[1].slug).toBe("fall-piece");
  });

  it("computes days until upcoming calendar month-day across year boundary", () => {
    expect(daysUntilMonthDay(new Date("2026-11-15T00:00:00Z"), "12-01")).toBe(16);
    expect(daysUntilMonthDay(new Date("2026-12-20T00:00:00Z"), "01-01")).toBe(12);
  });
});
