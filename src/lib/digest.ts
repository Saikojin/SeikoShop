import { daysUntilMonthDay } from "./theme-resolver";

export type ThemeMetricRow = {
  themeSlug: string;
  themeName: string;
  views: number;
  prevViews: number;
  externalClicks: number;
  addToCarts: number;
  orders: number;
  revenueCents: number;
  conversionRatePct: number;
  publishedArtworksCount: number;
};

export type BoostAlert = {
  themeSlug: string;
  themeName: string;
  alertType: "low_conversion" | "seasonal_inventory_gap" | "external_demand";
  severity: "high" | "medium";
  headline: string;
  recommendation: string;
};

export type WeeklyDigestReport = {
  periodStartIso: string;
  periodEndIso: string;
  totalViews: number;
  totalExternalClicks: number;
  totalOrders: number;
  totalRevenueCents: number;
  scorecard: ThemeMetricRow[];
  boostAlerts: BoostAlert[];
};

export function buildWeeklyDigestReport(params: {
  asOfDate: Date;
  periodStart: Date;
  periodEnd: Date;
  themes: Array<{ id: string; slug: string; name: string }>;
  rules: Array<{
    themeId: string;
    ruleType: string;
    startMonthDay: string | null;
    isActive: boolean;
  }>;
  publishedCountsBySlug: Record<string, number>;
  currentEvents: Array<{
    eventType: string;
    themeSlug: string | null;
    metadata: Record<string, unknown> | null;
  }>;
  previousEvents: Array<{
    eventType: string;
    themeSlug: string | null;
  }>;
  currentOrderItems: Array<{
    matchedThemeSlug: string | null;
    quantity: number;
    unitPriceCents: number;
  }>;
  minSeasonalArtworks?: number;
  seasonalLeadDays?: number;
}): WeeklyDigestReport {
  const minSeasonalArtworks = params.minSeasonalArtworks ?? 8;
  const seasonalLeadDays = params.seasonalLeadDays ?? 30;

  const bySlug = new Map<string, ThemeMetricRow>();
  for (const t of params.themes) {
    bySlug.set(t.slug, {
      themeSlug: t.slug,
      themeName: t.name,
      views: 0,
      prevViews: 0,
      externalClicks: 0,
      addToCarts: 0,
      orders: 0,
      revenueCents: 0,
      conversionRatePct: 0,
      publishedArtworksCount: params.publishedCountsBySlug[t.slug] ?? 0,
    });
  }

  for (const ev of params.currentEvents) {
    const slug = ev.themeSlug ?? "unthemed";
    const row = bySlug.get(slug);
    if (!row) continue;
    if (ev.eventType === "artwork_view") row.views += 1;
    if (ev.eventType === "external_click") row.externalClicks += 1;
    if (ev.eventType === "add_to_cart") row.addToCarts += 1;
  }

  for (const ev of params.previousEvents) {
    if (ev.eventType !== "artwork_view") continue;
    const slug = ev.themeSlug ?? "unthemed";
    const row = bySlug.get(slug);
    if (row) row.prevViews += 1;
  }

  for (const item of params.currentOrderItems) {
    const slug = item.matchedThemeSlug ?? "unthemed";
    const row = bySlug.get(slug);
    if (!row) continue;
    row.orders += item.quantity;
    row.revenueCents += item.quantity * item.unitPriceCents;
  }

  const scorecard = Array.from(bySlug.values())
    .map((row) => ({
      ...row,
      conversionRatePct:
        row.views > 0
          ? Number(((row.orders / row.views) * 100).toFixed(2))
          : 0,
    }))
    .sort(
      (a, b) =>
        b.revenueCents - a.revenueCents ||
        b.views - a.views ||
        a.themeName.localeCompare(b.themeName)
    );

  const boostAlerts: BoostAlert[] = [];

  // 1. High views, low conversion
  const activeViewRows = scorecard.filter((r) => r.views >= 10);
  if (activeViewRows.length >= 2) {
    const sortedViews = [...activeViewRows]
      .map((r) => r.views)
      .sort((a, b) => a - b);
    const viewThreshold = sortedViews[Math.floor(sortedViews.length * 0.5)] ?? 10;

    const sortedConv = [...activeViewRows]
      .map((r) => r.conversionRatePct)
      .sort((a, b) => a - b);
    const medianConv = sortedConv[Math.floor(sortedConv.length / 2)] ?? 1;

    for (const row of activeViewRows) {
      if (row.views >= viewThreshold && row.conversionRatePct < Math.max(medianConv, 1.5)) {
        boostAlerts.push({
          themeSlug: row.themeSlug,
          themeName: row.themeName,
          alertType: "low_conversion",
          severity: "high",
          headline: `${row.themeName} has ${row.views} views but ${row.conversionRatePct}% order conversion`,
          recommendation:
            "Review sticker and print pricing, add fresh mockups, or pin top pieces on the storefront.",
        });
      }
    }
  }

  // 2. Upcoming seasonal inventory gap
  const themeById = new Map(params.themes.map((t) => [t.id, t]));
  const alertedGapSlugs = new Set<string>();
  for (const rule of params.rules) {
    if (!rule.isActive || rule.ruleType !== "calendar_window" || !rule.startMonthDay) {
      continue;
    }
    const theme = themeById.get(rule.themeId);
    if (!theme || alertedGapSlugs.has(theme.slug)) continue;

    const daysAway = daysUntilMonthDay(params.asOfDate, rule.startMonthDay);
    const count = params.publishedCountsBySlug[theme.slug] ?? 0;

    if (daysAway !== null && daysAway >= 0 && daysAway <= seasonalLeadDays && count < minSeasonalArtworks) {
      alertedGapSlugs.add(theme.slug);
      boostAlerts.push({
        themeSlug: theme.slug,
        themeName: theme.name,
        alertType: "seasonal_inventory_gap",
        severity: "high",
        headline: `${theme.name} starts in ${daysAway} days with only ${count} published artworks`,
        recommendation: `Bulk upload and tag at least ${minSeasonalArtworks - count} more artworks for ${theme.name} before the schedule activates.`,
      });
    }
  }

  // 3. Strong external marketplace demand without direct orders
  for (const row of scorecard) {
    if (row.externalClicks >= 5 && row.orders === 0) {
      boostAlerts.push({
        themeSlug: row.themeSlug,
        themeName: row.themeName,
        alertType: "external_demand",
        severity: "medium",
        headline: `${row.themeName} drove ${row.externalClicks} outbound marketplace clicks with 0 direct orders`,
        recommendation:
          "Enable direct sticker and art print templates on these pieces to capture higher-margin on-site sales.",
      });
    }
  }

  return {
    periodStartIso: params.periodStart.toISOString(),
    periodEndIso: params.periodEnd.toISOString(),
    totalViews: scorecard.reduce((sum, r) => sum + r.views, 0),
    totalExternalClicks: scorecard.reduce((sum, r) => sum + r.externalClicks, 0),
    totalOrders: scorecard.reduce((sum, r) => sum + r.orders, 0),
    totalRevenueCents: scorecard.reduce((sum, r) => sum + r.revenueCents, 0),
    scorecard,
    boostAlerts,
  };
}

export function renderDigestEmail(report: WeeklyDigestReport): {
  subject: string;
  textBody: string;
  htmlBody: string;
} {
  const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
  const subject = `SeikoShop Weekly Theme Digest (${report.boostAlerts.length} boost alert${
    report.boostAlerts.length === 1 ? "" : "s"
  })`;

  const alertLines =
    report.boostAlerts.length === 0
      ? ["No urgent boost alerts this week."]
      : report.boostAlerts.map(
          (a) => `- [${a.severity.toUpperCase()}] ${a.headline}\n  Action: ${a.recommendation}`
        );

  const scoreLines = report.scorecard.map(
    (r) =>
      `${r.themeName.padEnd(14)} | Views: ${String(r.views).padStart(4)} | Ext Clicks: ${String(
        r.externalClicks
      ).padStart(3)} | Orders: ${String(r.orders).padStart(3)} | Rev: ${money(
        r.revenueCents
      ).padStart(8)} | Conv: ${r.conversionRatePct}% | Artworks: ${r.publishedArtworksCount}`
  );

  const textBody = [
    `SeikoShop Weekly Theme Digest`,
    `Window: ${report.periodStartIso.slice(0, 10)} to ${report.periodEndIso.slice(0, 10)}`,
    `Totals: ${report.totalViews} views, ${report.totalExternalClicks} marketplace clicks, ${report.totalOrders} orders, ${money(
      report.totalRevenueCents
    )} revenue`,
    ``,
    `BOOST CANDIDATES`,
    ...alertLines,
    ``,
    `THEME SCORECARD`,
    ...scoreLines,
  ].join("\n");

  const htmlAlerts =
    report.boostAlerts.length === 0
      ? `<p style="color:#b8aea0;">No urgent boost alerts this week.</p>`
      : report.boostAlerts
          .map(
            (a) => `
          <div style="border:1px solid rgba(255,255,255,0.12);background:#14141a;padding:12px 14px;border-radius:8px;margin-bottom:10px;">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.2px;color:${
              a.severity === "high" ? "#e09f5a" : "#9ca3af"
            };">${a.alertType.replace(/_/g, " ")}</div>
            <div style="font-size:15px;font-weight:600;color:#faf7f2;margin-top:4px;">${a.headline}</div>
            <div style="font-size:13px;color:#b8aea0;margin-top:4px;">${a.recommendation}</div>
          </div>`
          )
          .join("");

  const htmlRows = report.scorecard
    .map(
      (r) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.08);color:#faf7f2;">${r.themeName}</td>
        <td style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.08);text-align:right;color:#dfd5c5;">${r.views}</td>
        <td style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.08);text-align:right;color:#dfd5c5;">${r.externalClicks}</td>
        <td style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.08);text-align:right;color:#dfd5c5;">${r.orders}</td>
        <td style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.08);text-align:right;color:#e09f5a;">${money(r.revenueCents)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.08);text-align:right;color:#b8aea0;">${r.conversionRatePct}%</td>
        <td style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.08);text-align:right;color:#b8aea0;">${r.publishedArtworksCount}</td>
      </tr>`
    )
    .join("");

  const htmlBody = `
  <div style="background:#08080a;color:#faf7f2;font-family:system-ui,sans-serif;padding:24px;max-width:720px;margin:0 auto;">
    <h1 style="font-family:Georgia,serif;font-size:24px;margin:0 0 6px;">SeikoShop Weekly Theme Digest</h1>
    <p style="color:#8c8478;font-size:13px;margin:0 0 20px;">${report.periodStartIso.slice(
      0,
      10
    )} to ${report.periodEndIso.slice(0, 10)}</p>
    <div style="display:flex;gap:12px;margin-bottom:24px;">
      <div style="flex:1;background:#131318;padding:12px;border-radius:8px;border:1px solid rgba(255,255,255,0.08);">
        <div style="font-size:11px;color:#8c8478;text-transform:uppercase;">Views</div>
        <div style="font-size:20px;font-weight:600;margin-top:4px;">${report.totalViews}</div>
      </div>
      <div style="flex:1;background:#131318;padding:12px;border-radius:8px;border:1px solid rgba(255,255,255,0.08);">
        <div style="font-size:11px;color:#8c8478;text-transform:uppercase;">Orders</div>
        <div style="font-size:20px;font-weight:600;margin-top:4px;">${report.totalOrders}</div>
      </div>
      <div style="flex:1;background:#131318;padding:12px;border-radius:8px;border:1px solid rgba(255,255,255,0.08);">
        <div style="font-size:11px;color:#8c8478;text-transform:uppercase;">Revenue</div>
        <div style="font-size:20px;font-weight:600;color:#e09f5a;margin-top:4px;">${money(
          report.totalRevenueCents
        )}</div>
      </div>
    </div>
    <h2 style="font-size:15px;text-transform:uppercase;letter-spacing:1.2px;color:#b8aea0;margin:0 0 12px;">Themes to boost</h2>
    ${htmlAlerts}
    <h2 style="font-size:15px;text-transform:uppercase;letter-spacing:1.2px;color:#b8aea0;margin:24px 0 12px;">Theme scorecard</h2>
    <table style="width:100%;border-collapse:collapse;font-size:13px;">
      <thead>
        <tr style="color:#8c8478;text-align:right;">
          <th style="text-align:left;padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.14);">Theme</th>
          <th style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.14);">Views</th>
          <th style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.14);">Ext</th>
          <th style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.14);">Orders</th>
          <th style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.14);">Revenue</th>
          <th style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.14);">Conv</th>
          <th style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.14);">Pieces</th>
        </tr>
      </thead>
      <tbody>${htmlRows}</tbody>
    </table>
  </div>`;

  return { subject, textBody, htmlBody };
}
