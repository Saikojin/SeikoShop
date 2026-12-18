import { describe, expect, it } from "vitest";
import { buildWeeklyDigestReport, renderDigestEmail } from "@/lib/digest";

describe("weekly digest", () => {
  it("flags low-conversion themes, upcoming seasonal inventory gaps, and external demand", () => {
    const asOfDate = new Date("2026-08-15T12:00:00Z"); // 17 days before Fall (09-01)
    const report = buildWeeklyDigestReport({
      asOfDate,
      periodStart: new Date("2026-08-08T12:00:00Z"),
      periodEnd: asOfDate,
      themes: [
        { id: "t-fall", slug: "fall", name: "Fall" },
        { id: "t-dys", slug: "dystopian", name: "Dystopian" },
        { id: "t-fan", slug: "fantasy", name: "Fantasy" },
      ],
      rules: [
        {
          themeId: "t-fall",
          ruleType: "calendar_window",
          startMonthDay: "09-01",
          isActive: true,
        },
      ],
      publishedCountsBySlug: {
        fall: 2, // below threshold of 8
        dystopian: 5,
        fantasy: 5,
      },
      currentEvents: [
        ...Array.from({ length: 40 }, () => ({
          eventType: "artwork_view",
          themeSlug: "dystopian",
          metadata: null,
        })),
        ...Array.from({ length: 6 }, () => ({
          eventType: "external_click",
          themeSlug: "dystopian",
          metadata: null,
        })),
        ...Array.from({ length: 20 }, () => ({
          eventType: "artwork_view",
          themeSlug: "fantasy",
          metadata: null,
        })),
      ],
      previousEvents: [],
      currentOrderItems: [
        { matchedThemeSlug: "fantasy", quantity: 2, unitPriceCents: 3200 },
      ],
    });

    const alertTypes = report.boostAlerts.map((a) => `${a.themeSlug}:${a.alertType}`);
    expect(alertTypes).toContain("fall:seasonal_inventory_gap");
    expect(alertTypes).toContain("dystopian:low_conversion");
    expect(alertTypes).toContain("dystopian:external_demand");
    expect(report.totalRevenueCents).toBe(6400);

    const rendered = renderDigestEmail(report);
    expect(rendered.subject).toContain("3 boost alerts");
    expect(rendered.textBody).toContain("Fall starts in 17 days");
    expect(rendered.htmlBody).toContain("$64.00");
  });
});
