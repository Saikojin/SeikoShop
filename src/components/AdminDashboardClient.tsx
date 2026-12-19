"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Calendar,
  Check,
  ExternalLink,
  LogOut,
  Mail,
  Package,
  Palette,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  Upload,
} from "lucide-react";
import type { WeeklyDigestReport } from "@/lib/digest";
import {
  MOOD_LIST,
  type AbVariant,
  type MoodSelection,
  type StorefrontConfig,
} from "@/lib/moods";

type ThemeItem = {
  id: string;
  slug: string;
  name: string;
  themeType: string;
  accentHex: string;
};

type ExternalListingItem = {
  id: string;
  marketplace: "redbubble" | "inprnt" | "society6" | "other";
  label: string;
  externalUrl: string;
};

type AdminArtwork = {
  id: string;
  slug: string;
  title: string;
  description: string;
  previewUrl: string;
  widthPx: number;
  heightPx: number;
  hasAlpha: boolean;
  status: "draft" | "published" | "archived";
  themes: Array<{ id: string; slug: string; name: string; accentHex: string }>;
  themeSlugs: string[];
  productCount: number;
  externalListings: ExternalListingItem[];
  createdAt: string;
};

type AdminRule = {
  id: string;
  themeId: string;
  label: string;
  ruleType: "calendar_window" | "manual_override" | "external_signal";
  priority: number;
  startMonthDay: string | null;
  endMonthDay: string | null;
  boostWeight: number;
  isActive: boolean;
};

type AdminOrder = {
  id: string;
  orderNumber: string;
  guestEmail: string;
  paymentProvider: string;
  podExternalId: string | null;
  status: string;
  totalCents: number;
  trackingNumber: string | null;
  createdAt: string;
  items: Array<{ id: string; artworkTitle: string; productLabel: string; quantity: number }>;
};

type MockEmailRow = {
  id: string;
  toEmail: string;
  subject: string;
  category: string;
  textBody: string;
  htmlBody: string;
  createdAt: string;
};

type Props = {
  adminEmail: string;
  initialArtworks: AdminArtwork[];
  themes: ThemeItem[];
  templates: Array<{ id: string; label: string; minWidthPx: number; minHeightPx: number }>;
  initialRules: AdminRule[];
  initialOrders: AdminOrder[];
  initialDigest: WeeklyDigestReport;
  initialEmails: MockEmailRow[];
  initialSettings: StorefrontConfig;
};

function formatMoney(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export function AdminDashboardClient({
  adminEmail,
  initialArtworks,
  themes,
  initialRules,
  initialOrders,
  initialDigest,
  initialEmails,
  initialSettings,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<
    "storefront" | "catalog" | "schedule" | "orders" | "analytics" | "emails"
  >("storefront");

  const [settings, setSettings] = useState<StorefrontConfig>(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [artworks, setArtworks] = useState<AdminArtwork[]>(initialArtworks);
  const [rules, setRules] = useState<AdminRule[]>(initialRules);
  const [orders, setOrders] = useState<AdminOrder[]>(initialOrders);
  const [digest, setDigest] = useState<WeeklyDigestReport>(initialDigest);
  const [emails, setEmails] = useState<MockEmailRow[]>(initialEmails);
  const [notice, setNotice] = useState<string | null>(null);

  // Bulk Upload State
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadThemes, setUploadThemes] = useState<string[]>([]);
  const [publishOnUpload, setPublishOnUpload] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Bulk Selection & Tagging State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filterTheme, setFilterTheme] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [batchThemeSlugs, setBatchThemeSlugs] = useState<string[]>([]);
  const [busyAction, setBusyAction] = useState(false);

  // Per-artwork external link editor
  const [editingArtId, setEditingArtId] = useState<string | null>(null);
  const [newExtMarket, setNewExtMarket] = useState<
    "redbubble" | "inprnt" | "society6" | "other"
  >("inprnt");
  const [newExtLabel, setNewExtLabel] = useState("Gallery Print on INPRNT");
  const [newExtUrl, setNewExtUrl] = useState("https://www.inprnt.com/");

  // Rule Creator + Date-Travel Simulator State
  const [ruleThemeId, setRuleThemeId] = useState(themes[4]?.id ?? themes[0]?.id ?? "");
  const [ruleLabel, setRuleLabel] = useState("Featured Drop Override");
  const [ruleType, setRuleType] = useState<"manual_override" | "calendar_window">(
    "manual_override"
  );
  const [ruleStartMd, setRuleStartMd] = useState("10-01");
  const [ruleEndMd, setRuleEndMd] = useState("10-31");
  const [simDate, setSimDate] = useState("2027-01-15");
  const [simResult, setSimResult] = useState<{
    primaryTheme: { theme: { name: string; slug: string }; reason: string } | null;
    featured: Array<{ id: string; title: string; previewUrl: string; matchedThemeSlug: string }>;
  } | null>(null);

  // Selected mock email preview
  const [selectedEmailId, setSelectedEmailId] = useState<string>(
    initialEmails[0]?.id ?? ""
  );

  const themeNameById = new Map(themes.map((t) => [t.id, t.name]));

  const saveStorefrontSettings = async (patch: Partial<StorefrontConfig>) => {
    const optimistic = { ...settings, ...patch };
    setSettings(optimistic);
    setSavingSettings(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(`Failed to update storefront controls: ${data.error}`);
      } else {
        setSettings(data.settings);
        setNotice(
          "Storefront controls saved. Refresh the main page to see your updates live."
        );
        router.refresh();
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const refreshArtworks = async () => {
    const res = await fetch("/api/admin/artworks");
    if (res.ok) {
      const data = await res.json();
      setArtworks(data.artworks);
    }
  };

  const refreshRules = async () => {
    const res = await fetch("/api/admin/rules");
    if (res.ok) {
      const data = await res.json();
      setRules(data.rules);
    }
  };

  const refreshOrders = async () => {
    const res = await fetch("/api/admin/orders");
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders);
    }
  };

  const refreshDigestAndEmails = async () => {
    const res = await fetch("/api/admin/digest");
    if (res.ok) {
      const data = await res.json();
      setDigest(data.report);
      setEmails(data.emails);
      if (data.emails[0] && !selectedEmailId) {
        setSelectedEmailId(data.emails[0].id);
      }
    }
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0) return;
    setUploading(true);
    setNotice(null);
    try {
      const fd = new FormData();
      for (const f of uploadFiles) fd.append("files", f);
      fd.append("themeSlugs", uploadThemes.join(","));
      fd.append("publishImmediately", String(publishOnUpload));

      const res = await fetch("/api/admin/artworks/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(`Upload failed: ${data.error}`);
      } else {
        setNotice(
          `Uploaded ${data.uploadedCount} artwork(s) with resized + watermarked previews.${
            data.errors?.length ? ` ${data.errors.length} failed.` : ""
          }`
        );
        setUploadFiles([]);
        await refreshArtworks();
      }
    } finally {
      setUploading(false);
    }
  };

  const runBulkAction = async (
    action: "add_themes" | "remove_themes" | "set_status" | "suggest_tags" | "delete",
    extra?: { status?: "draft" | "published" | "archived" }
  ) => {
    if (selectedIds.length === 0) return;
    setBusyAction(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/artworks/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          artworkIds: selectedIds,
          action,
          themeSlugs: batchThemeSlugs,
          status: extra?.status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(`Batch action failed: ${data.error}`);
      } else {
        setNotice(
          action === "suggest_tags"
            ? `Applied AI-suggested theme tags to ${selectedIds.length} artwork(s).`
            : `Updated ${selectedIds.length} artwork(s).`
        );
        if (action === "delete") setSelectedIds([]);
        await refreshArtworks();
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddExternalListing = async (artwork: AdminArtwork) => {
    const nextListings = [
      ...artwork.externalListings.map((l) => ({
        marketplace: l.marketplace,
        label: l.label,
        externalUrl: l.externalUrl,
      })),
      {
        marketplace: newExtMarket,
        label: newExtLabel,
        externalUrl: newExtUrl,
      },
    ];
    const res = await fetch(`/api/admin/artworks/${artwork.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ externalListings: nextListings }),
    });
    if (res.ok) {
      setNotice(`Attached ${newExtMarket} listing to "${artwork.title}".`);
      await refreshArtworks();
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        themeId: ruleThemeId,
        label: ruleLabel,
        ruleType,
        priority: ruleType === "manual_override" ? 50 : 15,
        startMonthDay: ruleType === "calendar_window" ? ruleStartMd : null,
        endMonthDay: ruleType === "calendar_window" ? ruleEndMd : null,
      }),
    });
    if (res.ok) {
      setNotice(`Created ${ruleType.replace("_", " ")} rule "${ruleLabel}".`);
      await refreshRules();
    }
  };

  const toggleRule = async (rule: AdminRule) => {
    await fetch("/api/admin/rules", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: rule.id, isActive: !rule.isActive }),
    });
    await refreshRules();
  };

  const deleteRule = async (id: string) => {
    await fetch(`/api/admin/rules?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await refreshRules();
  };

  const runDateSimulation = async (dateStr: string) => {
    setSimDate(dateStr);
    const res = await fetch(`/api/storefront?asOf=${encodeURIComponent(dateStr)}`);
    if (res.ok) {
      const data = await res.json();
      setSimResult(data);
    }
  };

  const simulateShipment = async (orderNumber: string) => {
    const res = await fetch("/api/webhooks/pod", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber,
        eventType: "package_shipped",
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setNotice(
        `Simulated Printful shipment for ${orderNumber} (Tracking: ${data.trackingNumber}).`
      );
      await Promise.all([refreshOrders(), refreshDigestAndEmails()]);
    }
  };

  const triggerDigestEmail = async () => {
    const res = await fetch("/api/admin/digest", { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setNotice(
        `Generated weekly digest email "${data.subject}" into the Mock Email Inbox.`
      );
      await refreshDigestAndEmails();
      setTab("emails");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const filteredArtworks = artworks.filter((a) => {
    if (filterStatus !== "all" && a.status !== filterStatus) return false;
    if (filterTheme !== "all" && !a.themeSlugs.includes(filterTheme)) return false;
    return true;
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleInArray = (list: string[], val: string, setter: (v: string[]) => void) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const activeEmail = emails.find((e) => e.id === selectedEmailId) ?? emails[0];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-subtle pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ember-400">
            SeikoShop Studio · {adminEmail}
          </p>
          <h1 className="mt-1 font-serif text-4xl tracking-tight text-ivory-50">
            Artwork Vault &amp; Merchandising Control
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded-md border border-subtle bg-obsidian-850 px-3.5 py-2 text-xs text-ivory-200 hover:border-strong"
          >
            View Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-md border border-subtle bg-obsidian-900 px-3.5 py-2 text-xs text-ivory-300 hover:text-ivory-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {notice && (
        <div className="mt-5 flex items-center justify-between rounded-lg border border-ember-400/40 bg-ember-500/10 px-4 py-3 text-xs text-ivory-100">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-mono text-[10px] uppercase text-ember-400"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-subtle pb-4">
        {[
          { id: "storefront", label: "Mood & Storefront Controls", icon: Palette },
          { id: "catalog", label: `Bulk Upload & Catalog (${artworks.length})`, icon: Upload },
          { id: "schedule", label: "Calendar & Date Simulator", icon: Calendar },
          { id: "orders", label: `Orders (${orders.length})`, icon: Package },
          { id: "analytics", label: `Digest & Alerts (${digest.boostAlerts.length})`, icon: BarChart3 },
          { id: "emails", label: `Mock Inbox (${emails.length})`, icon: Mail },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors duration-150 ${
                active
                  ? "border-accent bg-accent/15 text-ink"
                  : "border-subtle bg-surface text-ink-secondary hover:border-strong hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4 text-accent" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 0: STOREFRONT MOOD & MOVED MAIN-PAGE CONTROLS */}
      {tab === "storefront" && (
        <div className="mt-8 space-y-8">
          {/* Mood & Thematic Palette Selector */}
          <section className="art-frame rounded-2xl p-6 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Storefront Mood &amp; Thematic Palettes
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm text-ink-secondary">
                  Choose a light, warm, or dark gallery mood, or select a thematic
                  configuration tailored to any season or meta-tag theme. Changes apply
                  immediately on the next main page refresh.
                </p>
              </div>
              {savingSettings && (
                <span className="pill-accent rounded-full px-3 py-1 text-xs font-semibold">
                  Saving...
                </span>
              )}
            </div>

            {/* Auto option */}
            <div className="mt-6">
              <button
                type="button"
                onClick={() => saveStorefrontSettings({ mood: "auto" })}
                className={`flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-colors duration-150 ${
                  settings.mood === "auto"
                    ? "border-accent bg-accent/10"
                    : "border-subtle bg-surface-alt/60 hover:border-strong"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-accent" />
                    <span className="font-display text-lg font-semibold text-ink">
                      Auto · Match Active Season or Pinned Theme
                    </span>
                    {settings.mood === "auto" && (
                      <span className="pill-accent rounded-full px-2.5 py-0.5 text-xs font-semibold">
                        Selected
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-ink-secondary">
                    Automatically shifts the palette and watercolor backdrop to match the
                    active season (Winter, Spring, Summer, Fall) or pinned thematic drop.
                  </p>
                </div>
              </button>
            </div>

            {/* Base Moods */}
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Core Gallery Moods
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-3">
                {MOOD_LIST.filter((m) => m.category === "base").map((m) => {
                  const selected = settings.mood === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        saveStorefrontSettings({ mood: m.id as MoodSelection })
                      }
                      className={`group overflow-hidden rounded-2xl border text-left transition-all duration-150 ${
                        selected
                          ? "border-accent ring-2 ring-accent/30"
                          : "border-subtle hover:border-strong"
                      }`}
                    >
                      <div
                        className="relative h-20 w-full overflow-hidden border-b border-subtle"
                        style={{ backgroundColor: m.swatches[0] }}
                      >
                        {m.backdropFile && (
                          <img
                            src={`/moods/${m.backdropFile}`}
                            alt=""
                            className="h-full w-full object-cover opacity-70"
                          />
                        )}
                        <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5">
                          {m.swatches.map((hex, i) => (
                            <span
                              key={i}
                              className="h-4 w-4 rounded-full border border-black/15 shadow-sm"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="bg-surface p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-base font-semibold text-ink">
                            {m.name}
                          </span>
                          <span className="text-xs font-semibold text-ink-muted">
                            {m.isDark ? "Dark" : "Light"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                          {m.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Seasonal & Thematic Meta-Tag Moods */}
            <div className="mt-7">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Seasonal &amp; Meta-Tag Thematic Configurations
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {MOOD_LIST.filter((m) => m.category !== "base").map((m) => {
                  const selected = settings.mood === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        saveStorefrontSettings({ mood: m.id as MoodSelection })
                      }
                      className={`group overflow-hidden rounded-2xl border text-left transition-all duration-150 ${
                        selected
                          ? "border-accent ring-2 ring-accent/30"
                          : "border-subtle hover:border-strong"
                      }`}
                    >
                      <div
                        className="relative h-20 w-full overflow-hidden border-b border-subtle"
                        style={{ backgroundColor: m.swatches[0] }}
                      >
                        {m.backdropFile && (
                          <img
                            src={`/moods/${m.backdropFile}`}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        )}
                        <div className="absolute bottom-2 left-2.5 flex items-center gap-1.5">
                          {m.swatches.map((hex, i) => (
                            <span
                              key={i}
                              className="h-3.5 w-3.5 rounded-full border border-black/20 shadow-sm"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="bg-surface p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-base font-semibold text-ink">
                            {m.name}
                          </span>
                          <span className="rounded-full bg-surface-alt px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                            {m.shortLabel}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                          {m.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Moved Main-Page Controls: A/B Variant, Date Travel, Collection Filter & Visibility */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* A/B Variant & Date Travel */}
            <section className="art-frame rounded-2xl p-6">
              <h3 className="font-display text-xl font-semibold text-ink">
                Layout Variant &amp; Date Travel
              </h3>
              <p className="mt-1 text-sm text-ink-secondary">
                Controls moved off the storefront top strip. Updates apply on the next
                main page refresh.
              </p>

              <div className="mt-5">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  A/B Test Layout Variant
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(
                    [
                      ["editorial", "A · Editorial Split"],
                      ["grid", "B · Grid-First"],
                      ["spotlight", "C · Spotlight Buy"],
                    ] as Array<[AbVariant, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => saveStorefrontSettings({ abVariant: id })}
                      className={`rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors duration-150 ${
                        settings.abVariant === id
                          ? "border-accent bg-accent text-accent-contrast"
                          : "border-subtle bg-surface-alt text-ink-secondary hover:border-strong hover:text-ink"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Date Travel Override
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[
                    ["", "Live Today"],
                    ["2027-01-15", "Jan (Winter)"],
                    ["2027-04-15", "Apr (Spring)"],
                    ["2027-07-15", "Jul (Summer)"],
                    ["2027-10-15", "Oct (Fall)"],
                  ].map(([dateVal, label]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() =>
                        saveStorefrontSettings({
                          asOfDateOverride: dateVal,
                          pinThemeSlug: "",
                        })
                      }
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                        settings.asOfDateOverride === dateVal && !settings.pinThemeSlug
                          ? "border-accent bg-accent/15 text-ink"
                          : "border-subtle bg-surface-alt text-ink-secondary hover:border-strong"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-semibold text-ink-muted">
                      Custom Date
                    </span>
                    <input
                      type="date"
                      value={settings.asOfDateOverride}
                      onChange={(e) =>
                        saveStorefrontSettings({ asOfDateOverride: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-subtle bg-surface-alt px-3 py-2 text-sm text-ink"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-ink-muted">
                      Pin Theme Override
                    </span>
                    <select
                      value={settings.pinThemeSlug}
                      onChange={(e) =>
                        saveStorefrontSettings({ pinThemeSlug: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-subtle bg-surface-alt px-3 py-2 text-sm text-ink"
                    >
                      <option value="">No Override (Seasonal Schedule)</option>
                      {themes.map((t) => (
                        <option key={t.id} value={t.slug}>
                          Pin: {t.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            </section>

            {/* Theme Filter, Card Tags & Payment Mode Badge */}
            <section className="art-frame rounded-2xl p-6">
              <h3 className="font-display text-xl font-semibold text-ink">
                Gallery Filter, Meta Tags &amp; Payment Notice
              </h3>
              <p className="mt-1 text-sm text-ink-secondary">
                Controls for the collection filter pills, artwork card tags, and Mock
                Payments badge moved off the main storefront.
              </p>

              <div className="mt-5">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Main Page Collection Filter
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      saveStorefrontSettings({ filterThemeSlug: "all" })
                    }
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                      settings.filterThemeSlug === "all"
                        ? "border-accent bg-accent text-accent-contrast"
                        : "border-subtle bg-surface-alt text-ink-secondary hover:border-strong"
                    }`}
                  >
                    All ({artworks.filter((a) => a.status === "published").length})
                  </button>
                  {themes.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        saveStorefrontSettings({ filterThemeSlug: t.slug })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                        settings.filterThemeSlug === t.slug
                          ? "border-accent bg-accent text-accent-contrast"
                          : "border-subtle bg-surface-alt text-ink-secondary hover:border-strong"
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: t.accentHex }}
                      />
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 space-y-3 border-t border-subtle pt-5">
                {[
                  {
                    key: "showMockPaymentsBadge" as const,
                    title: "Show Mock Payments Badge in Header",
                    desc: "Payment mode is currently Mock Test Mode. Keep hidden for clean buyer previews.",
                    checked: settings.showMockPaymentsBadge,
                  },
                  {
                    key: "showCardThemeTags" as const,
                    title: "Show Meta-Tag Badges on Gallery Cards",
                    desc: "Displays theme pills (e.g. Winter, Fantasy) on top-left of gallery card images.",
                    checked: settings.showCardThemeTags,
                  },
                  {
                    key: "showThemeFilterPills" as const,
                    title: "Show Theme Filter Pills in Hero",
                    desc: "Exposes the quick theme filter pills directly underneath hero CTA buttons.",
                    checked: settings.showThemeFilterPills,
                  },
                ].map((toggle) => (
                  <button
                    key={toggle.key}
                    type="button"
                    role="switch"
                    aria-checked={toggle.checked}
                    onClick={() =>
                      saveStorefrontSettings({ [toggle.key]: !toggle.checked })
                    }
                    className={`flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border p-3.5 text-left transition-colors duration-150 ${
                      toggle.checked
                        ? "border-accent bg-accent/10"
                        : "border-subtle bg-surface-alt/60 hover:border-strong"
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-ink">
                        {toggle.title}
                      </div>
                      <div className="mt-0.5 text-xs text-ink-secondary">
                        {toggle.desc}
                      </div>
                    </div>
                    <span className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          toggle.checked ? "text-accent" : "text-ink-muted"
                        }`}
                      >
                        {toggle.checked ? "Visible" : "Hidden"}
                      </span>
                      <span
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          toggle.checked
                            ? "bg-accent"
                            : "border border-subtle bg-surface-hover"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                            toggle.checked ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 1: BULK UPLOAD & CATALOG */}
      {tab === "catalog" && (
        <div className="mt-8 space-y-8">
          {/* Bulk Upload Panel */}
          <section className="art-frame rounded-xl p-6">
            <h2 className="font-serif text-2xl text-ivory-50">
              Bulk Artwork Uploader
            </h2>
            <p className="mt-1 text-xs text-ivory-400">
              Upload one or dozens of PNG, JPG, or WebP masters at once. Each
              file is stored clean in private master storage and automatically
              resized + watermarked for public display.
            </p>

            <div className="mt-5 grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <label className="flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-subtle bg-obsidian-950/70 p-6 text-center transition-colors duration-150 hover:border-ember-400/60">
                  <Upload className="h-6 w-6 text-ember-400" />
                  <span className="mt-2 text-sm text-ivory-100">
                    {uploadFiles.length > 0
                      ? `${uploadFiles.length} image file(s) ready to process`
                      : "Click to select multiple artwork images"}
                  </span>
                  <span className="mt-1 text-xs text-ivory-400">
                    PNG, JPG, WebP · Automatic 300 DPI eligibility check
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      setUploadFiles(Array.from(e.target.files ?? []))
                    }
                  />
                </label>
              </div>

              <div className="flex flex-col justify-between lg:col-span-6">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ivory-400">
                    Pre-tag batch with themes (optional)
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {themes.map((t) => {
                      const active = uploadThemes.includes(t.slug);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            toggleInArray(uploadThemes, t.slug, setUploadThemes)
                          }
                          className={`rounded-full border px-3 py-1 text-xs transition-colors duration-150 ${
                            active
                              ? "border-ember-400 bg-ember-500/20 text-ivory-50"
                              : "border-subtle bg-obsidian-950 text-ivory-300"
                          }`}
                        >
                          {t.name}
                        </button>
                      );
                    })}
                  </div>

                  <label className="mt-4 inline-flex items-center gap-2 text-xs text-ivory-300">
                    <input
                      type="checkbox"
                      checked={publishOnUpload}
                      onChange={(e) => setPublishOnUpload(e.target.checked)}
                      className="rounded border-strong bg-obsidian-950"
                    />
                    Publish directly to storefront (unchecked saves as Draft for
                    tagging first)
                  </label>
                </div>

                <button
                  type="button"
                  disabled={uploading || uploadFiles.length === 0}
                  onClick={handleUpload}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-md bg-ember-500 px-5 py-3 text-sm font-medium text-obsidian-950 hover:bg-ember-400 disabled:opacity-40"
                >
                  <Upload className="h-4 w-4" />
                  {uploading
                    ? "Processing Masters & Watermarks..."
                    : `Upload ${uploadFiles.length || ""} Artwork(s)`}
                </button>
              </div>
            </div>
          </section>

          {/* Batch Tagging Bar */}
          <section className="art-frame rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-subtle pb-4">
              <div>
                <h2 className="font-serif text-2xl text-ivory-50">
                  Catalog Staging &amp; Batch Tagging
                </h2>
                <p className="text-xs text-ivory-400">
                  Select multiple artworks below to apply theme tags, run AI tag
                  suggestions, or bulk publish.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterTheme}
                  onChange={(e) => setFilterTheme(e.target.value)}
                  className="rounded-md border border-subtle bg-obsidian-950 px-3 py-1.5 text-xs text-ivory-100"
                >
                  <option value="all">All themes</option>
                  {themes.map((t) => (
                    <option key={t.id} value={t.slug}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="rounded-md border border-subtle bg-obsidian-950 px-3 py-1.5 text-xs text-ivory-100"
                >
                  <option value="all">All statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIds(
                      selectedIds.length === filteredArtworks.length
                        ? []
                        : filteredArtworks.map((a) => a.id)
                    )
                  }
                  className="rounded-md border border-subtle bg-obsidian-900 px-3 py-1.5 text-xs text-ivory-200"
                >
                  {selectedIds.length === filteredArtworks.length &&
                  filteredArtworks.length > 0
                    ? "Clear Selection"
                    : "Select Visible"}
                </button>
              </div>
            </div>

            {/* Active batch toolbar */}
            {selectedIds.length > 0 && (
              <div className="mt-4 rounded-lg border border-ember-500/35 bg-ember-500/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs text-ember-400">
                    {selectedIds.length} artwork(s) selected
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => runBulkAction("suggest_tags")}
                      className="inline-flex items-center gap-1.5 rounded bg-obsidian-900 px-3 py-1.5 text-xs text-ivory-100 hover:bg-obsidian-800"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-ember-400" />
                      AI Suggest Tags
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() =>
                        runBulkAction("set_status", { status: "published" })
                      }
                      className="inline-flex items-center gap-1.5 rounded bg-ember-500 px-3 py-1.5 text-xs font-medium text-obsidian-950 hover:bg-ember-400"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Publish Selected
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() =>
                        runBulkAction("set_status", { status: "draft" })
                      }
                      className="rounded border border-subtle bg-obsidian-900 px-3 py-1.5 text-xs text-ivory-200"
                    >
                      Move to Draft
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => runBulkAction("delete")}
                      className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-500/15 px-3 py-1.5 text-xs text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-subtle pt-3">
                  <Tag className="h-3.5 w-3.5 text-ivory-400" />
                  {themes.map((t) => {
                    const active = batchThemeSlugs.includes(t.slug);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          toggleInArray(batchThemeSlugs, t.slug, setBatchThemeSlugs)
                        }
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] ${
                          active
                            ? "border-ember-400 bg-ember-500/25 text-ivory-50"
                            : "border-subtle bg-obsidian-950 text-ivory-300"
                        }`}
                      >
                        {t.name}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={busyAction || batchThemeSlugs.length === 0}
                    onClick={() => runBulkAction("add_themes")}
                    className="ml-auto rounded bg-ivory-50 px-3 py-1 text-xs font-medium text-obsidian-950 disabled:opacity-40"
                  >
                    + Apply Tags
                  </button>
                  <button
                    type="button"
                    disabled={busyAction || batchThemeSlugs.length === 0}
                    onClick={() => runBulkAction("remove_themes")}
                    className="rounded border border-subtle px-3 py-1 text-xs text-ivory-200 disabled:opacity-40"
                  >
                    - Remove Tags
                  </button>
                </div>
              </div>
            )}

            {/* Artworks Grid */}
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredArtworks.map((art) => {
                const checked = selectedIds.includes(art.id);
                const isEditing = editingArtId === art.id;
                return (
                  <div
                    key={art.id}
                    className={`rounded-lg border p-3.5 transition-colors duration-150 ${
                      checked
                        ? "border-ember-400/70 bg-obsidian-800"
                        : "border-subtle bg-obsidian-950"
                    }`}
                  >
                    <div className="flex gap-3.5">
                      <img
                        src={art.previewUrl}
                        alt={art.title}
                        className="h-20 w-20 shrink-0 rounded border border-subtle object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelect(art.id)}
                            />
                            <span className="truncate font-serif text-base text-ivory-50">
                              {art.title}
                            </span>
                          </label>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                              art.status === "published"
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-white/[0.08] text-ivory-400"
                            }`}
                          >
                            {art.status}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[10px] tabular-nums text-ivory-400">
                          {art.widthPx}x{art.heightPx}px · {art.productCount}{" "}
                          Printful · {art.externalListings.length} partner
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {art.themes.length === 0 ? (
                            <span className="text-[10px] text-ivory-400">
                              Untagged
                            </span>
                          ) : (
                            art.themes.map((t) => (
                              <span
                                key={t.id}
                                className="rounded-full border border-subtle bg-obsidian-900 px-2 py-0.5 text-[10px] text-ivory-200"
                              >
                                {t.name}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-subtle pt-2.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingArtId(isEditing ? null : art.id)
                        }
                        className="text-ember-400 hover:underline"
                      >
                        {isEditing
                          ? "Close Partner Links"
                          : "+ Partner Marketplace Link"}
                      </button>
                      <Link
                        href={`/art/${art.slug}`}
                        className="inline-flex items-center gap-1 text-ivory-400 hover:text-ivory-100"
                      >
                        Preview
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>

                    {isEditing && (
                      <div className="mt-3 space-y-2 rounded border border-subtle bg-obsidian-900 p-3 text-xs">
                        {art.externalListings.map((l) => (
                          <div
                            key={l.id}
                            className="flex items-center justify-between text-[11px] text-ivory-300"
                          >
                            <span>
                              [{l.marketplace}] {l.label}
                            </span>
                          </div>
                        ))}
                        <div className="grid gap-2 pt-1">
                          <select
                            value={newExtMarket}
                            onChange={(e) =>
                              setNewExtMarket(
                                e.target.value as typeof newExtMarket
                              )
                            }
                            className="rounded border border-subtle bg-obsidian-950 px-2 py-1 text-xs"
                          >
                            <option value="inprnt">INPRNT</option>
                            <option value="redbubble">Redbubble</option>
                            <option value="society6">Society6</option>
                            <option value="other">Other</option>
                          </select>
                          <input
                            type="text"
                            value={newExtLabel}
                            onChange={(e) => setNewExtLabel(e.target.value)}
                            placeholder="Button label"
                            className="rounded border border-subtle bg-obsidian-950 px-2 py-1 text-xs"
                          />
                          <input
                            type="url"
                            value={newExtUrl}
                            onChange={(e) => setNewExtUrl(e.target.value)}
                            placeholder="https://..."
                            className="rounded border border-subtle bg-obsidian-950 px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddExternalListing(art)}
                            className="rounded bg-ember-500 px-3 py-1.5 text-xs font-medium text-obsidian-950"
                          >
                            Add Partner Listing
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: CALENDAR SCHEDULES & DATE-TRAVEL SIMULATOR */}
      {tab === "schedule" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className="art-frame rounded-xl p-6">
              <h2 className="font-serif text-2xl text-ivory-50">
                Active Merchandising Rules
              </h2>
              <p className="mt-1 text-xs text-ivory-400">
                Manual overrides always outrank seasonal calendar windows.
                External trend signals (v2) slot cleanly in between.
              </p>

              <div className="mt-4 space-y-3">
                {rules.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-start justify-between gap-4 rounded-lg border border-subtle bg-obsidian-950 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-ivory-100">
                          {r.label}
                        </span>
                        <span className="shrink-0 rounded bg-white/[0.08] px-2 py-0.5 font-mono text-[10px] uppercase text-ember-400">
                          {r.ruleType.replace("_", " ")}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-ivory-400">
                        Theme: {themeNameById.get(r.themeId) ?? "Unknown"}
                        {r.startMonthDay && r.endMonthDay
                          ? ` · Window ${r.startMonthDay} to ${r.endMonthDay}`
                          : " · Active immediately"}
                        {" · "}Priority {r.priority}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleRule(r)}
                        className={`rounded border px-2.5 py-1 text-xs ${
                          r.isActive
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                            : "border-subtle bg-obsidian-900 text-ivory-400"
                        }`}
                      >
                        {r.isActive ? "Active" : "Paused"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteRule(r.id)}
                        className="p-1.5 text-ivory-400 hover:text-red-400"
                        aria-label="Delete rule"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="art-frame rounded-xl p-6">
              <h3 className="font-serif text-xl text-ivory-50">
                Add Override or Calendar Window
              </h3>
              <form onSubmit={handleCreateRule} className="mt-4 grid gap-3 sm:grid-cols-2">
                <label>
                  <span className="text-xs text-ivory-300">Theme</span>
                  <select
                    value={ruleThemeId}
                    onChange={(e) => setRuleThemeId(e.target.value)}
                    className="mt-1 w-full rounded border border-subtle bg-obsidian-950 px-3 py-2 text-sm text-ivory-100"
                  >
                    {themes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span className="text-xs text-ivory-300">Rule type</span>
                  <select
                    value={ruleType}
                    onChange={(e) =>
                      setRuleType(e.target.value as typeof ruleType)
                    }
                    className="mt-1 w-full rounded border border-subtle bg-obsidian-950 px-3 py-2 text-sm text-ivory-100"
                  >
                    <option value="manual_override">
                      Manual Override (Pin Now)
                    </option>
                    <option value="calendar_window">
                      Seasonal Calendar Window
                    </option>
                  </select>
                </label>

                <label className="sm:col-span-2">
                  <span className="text-xs text-ivory-300">Rule label</span>
                  <input
                    type="text"
                    value={ruleLabel}
                    onChange={(e) => setRuleLabel(e.target.value)}
                    required
                    className="mt-1 w-full rounded border border-subtle bg-obsidian-950 px-3 py-2 text-sm text-ivory-100"
                  />
                </label>

                {ruleType === "calendar_window" && (
                  <>
                    <label>
                      <span className="text-xs text-ivory-300">
                        Start (MM-DD)
                      </span>
                      <input
                        type="text"
                        value={ruleStartMd}
                        onChange={(e) => setRuleStartMd(e.target.value)}
                        placeholder="10-01"
                        className="mt-1 w-full rounded border border-subtle bg-obsidian-950 px-3 py-2 font-mono text-sm text-ivory-100"
                      />
                    </label>
                    <label>
                      <span className="text-xs text-ivory-300">
                        End (MM-DD)
                      </span>
                      <input
                        type="text"
                        value={ruleEndMd}
                        onChange={(e) => setRuleEndMd(e.target.value)}
                        placeholder="10-31"
                        className="mt-1 w-full rounded border border-subtle bg-obsidian-950 px-3 py-2 font-mono text-sm text-ivory-100"
                      />
                    </label>
                  </>
                )}

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-md bg-ember-500 px-4 py-2.5 text-sm font-medium text-obsidian-950 sm:col-span-2"
                >
                  <Plus className="h-4 w-4" />
                  Save Merchandising Rule
                </button>
              </form>
            </section>
          </div>

          {/* Date-Travel Simulator */}
          <div className="lg:col-span-5">
            <section className="art-frame rounded-xl p-6">
              <h2 className="font-serif text-2xl text-ivory-50">
                Date-Travel Storefront Simulator
              </h2>
              <p className="mt-1 text-xs text-ivory-400">
                Verify which theme and artworks automatically appear on any date
                of the year without waiting for the calendar to change.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  { label: "Jan 15 (Winter)", date: "2027-01-15" },
                  { label: "Apr 15 (Spring)", date: "2027-04-15" },
                  { label: "Jul 15 (Summer)", date: "2027-07-15" },
                  { label: "Oct 15 (Fall)", date: "2027-10-15" },
                ].map((preset) => (
                  <button
                    key={preset.date}
                    type="button"
                    onClick={() => runDateSimulation(preset.date)}
                    className="rounded-full border border-subtle bg-obsidian-950 px-3 py-1 text-xs text-ivory-200 hover:border-ember-400/60"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 flex gap-2">
                <input
                  type="date"
                  value={simDate}
                  onChange={(e) => setSimDate(e.target.value)}
                  className="flex-1 rounded border border-subtle bg-obsidian-950 px-3 py-2 font-mono text-sm text-ivory-100"
                />
                <button
                  type="button"
                  onClick={() => runDateSimulation(simDate)}
                  className="rounded-md bg-ivory-50 px-4 py-2 text-xs font-medium text-obsidian-950"
                >
                  Simulate
                </button>
              </div>

              {simResult && (
                <div className="mt-5 rounded-lg border border-subtle bg-obsidian-950 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ember-400">
                        Resolved Primary Theme
                      </p>
                      <p className="font-serif text-xl text-ivory-50">
                        {simResult.primaryTheme?.theme.name ?? "Evergreen"}
                      </p>
                      <p className="text-xs text-ivory-400">
                        {simResult.primaryTheme?.reason}
                      </p>
                    </div>
                    <Link
                      href={`/?asOf=${encodeURIComponent(simDate)}`}
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-ember-400/40 px-2.5 py-1.5 text-xs text-ember-400 hover:bg-ember-500/10"
                    >
                      Open Live Preview
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {simResult.featured.slice(0, 6).map((art) => (
                      <div
                        key={art.id}
                        className="overflow-hidden rounded border border-subtle bg-obsidian-900"
                      >
                        <img
                          src={art.previewUrl}
                          alt={art.title}
                          className="aspect-square w-full object-cover"
                        />
                        <div className="p-1.5">
                          <p className="truncate text-[10px] text-ivory-100">
                            {art.title}
                          </p>
                          <p className="font-mono text-[9px] text-ember-400">
                            {art.matchedThemeSlug}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: ORDERS & PRINTFUL SHIPMENT SIMULATOR */}
      {tab === "orders" && (
        <section className="art-frame mt-8 rounded-xl p-6">
          <h2 className="font-serif text-2xl text-ivory-50">
            Guest Orders &amp; Mock Fulfillment
          </h2>
          <p className="mt-1 text-xs text-ivory-400">
            Orders placed through mocked Stripe or PayPal appear here. Trigger a
            simulated Printful shipment webhook to update the guest tracking
            page and generate a shipping email.
          </p>

          {orders.length === 0 ? (
            <div className="mt-6 rounded-lg border border-subtle bg-obsidian-950 p-8 text-center text-sm text-ivory-400">
              No orders yet. Add an artwork to your bag on the storefront and
              complete a mock Stripe or PayPal checkout to test end to end.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-subtle bg-obsidian-950 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-sm font-medium text-ivory-50">
                        {order.orderNumber}
                      </span>
                      <span className="rounded bg-white/[0.08] px-2 py-0.5 font-mono text-[10px] uppercase text-ember-400">
                        {order.status.replace(/_/g, " ")}
                      </span>
                      <span className="font-mono text-[10px] uppercase text-ivory-400">
                        {order.paymentProvider}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ivory-400">
                      {order.guestEmail} ·{" "}
                      {order.items
                        .map((i) => `${i.quantity}x ${i.artworkTitle} (${i.productLabel})`)
                        .join(", ")}
                    </p>
                    {order.podExternalId && (
                      <p className="mt-0.5 font-mono text-[11px] text-ivory-400">
                        Printful ref: {order.podExternalId}
                        {order.trackingNumber
                          ? ` · USPS ${order.trackingNumber}`
                          : ""}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm tabular-nums text-ember-400">
                      {formatMoney(order.totalCents)}
                    </span>
                    <Link
                      href={`/orders/${order.orderNumber}`}
                      className="rounded border border-subtle px-3 py-1.5 text-xs text-ivory-200 hover:border-strong"
                    >
                      View Tracker
                    </Link>
                    {order.status === "pod_submitted" && (
                      <button
                        type="button"
                        onClick={() => simulateShipment(order.orderNumber)}
                        className="inline-flex items-center gap-1.5 rounded bg-ember-500 px-3 py-1.5 text-xs font-medium text-obsidian-950 hover:bg-ember-400"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        Simulate Printful Shipped
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: ANALYTICS & WEEKLY DIGEST */}
      {tab === "analytics" && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl text-ivory-50">
                Weekly Theme Scorecard &amp; Boost Alerts
              </h2>
              <p className="text-xs text-ivory-400">
                Window: {digest.periodStartIso.slice(0, 10)} to{" "}
                {digest.periodEndIso.slice(0, 10)}
              </p>
            </div>
            <button
              type="button"
              onClick={triggerDigestEmail}
              className="inline-flex items-center gap-2 rounded-md bg-ember-500 px-4 py-2.5 text-xs font-medium text-obsidian-950 hover:bg-ember-400"
            >
              <Mail className="h-3.5 w-3.5" />
              Generate Weekly Digest Email Now
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            {[
              { label: "7-Day Views", value: String(digest.totalViews) },
              { label: "Partner Clicks", value: String(digest.totalExternalClicks) },
              { label: "Direct Orders", value: String(digest.totalOrders) },
              { label: "Direct Revenue", value: formatMoney(digest.totalRevenueCents) },
            ].map((stat) => (
              <div key={stat.label} className="art-frame rounded-xl p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ivory-400">
                  {stat.label}
                </p>
                <p className="mt-2 font-mono text-2xl tabular-nums text-ivory-50">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* Boost alerts */}
          <section className="art-frame rounded-xl p-6">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ember-400">
              Themes Flagged to Boost ({digest.boostAlerts.length})
            </h3>
            <div className="mt-4 space-y-3">
              {digest.boostAlerts.length === 0 ? (
                <p className="text-xs text-ivory-400">
                  No boost alerts triggered for the current 7-day window.
                </p>
              ) : (
                digest.boostAlerts.map((alert, idx) => (
                  <div
                    key={`${alert.themeSlug}-${idx}`}
                    className="rounded-lg border border-ember-500/30 bg-obsidian-950 p-4"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ember-400">
                      {alert.alertType.replace(/_/g, " ")} · {alert.severity}
                    </p>
                    <p className="mt-1 text-sm font-medium text-ivory-50">
                      {alert.headline}
                    </p>
                    <p className="mt-1 text-xs text-ivory-400">
                      {alert.recommendation}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Scorecard table */}
          <section className="art-frame overflow-x-auto rounded-xl p-6">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-subtle font-mono text-[10px] uppercase tracking-[0.14em] text-ivory-400">
                  <th className="pb-3">Theme</th>
                  <th className="pb-3 text-right">Views</th>
                  <th className="pb-3 text-right">Partner Clicks</th>
                  <th className="pb-3 text-right">Orders</th>
                  <th className="pb-3 text-right">Revenue</th>
                  <th className="pb-3 text-right">Conv %</th>
                  <th className="pb-3 text-right">Published Art</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10 font-mono tabular-nums">
                {digest.scorecard.map((row) => (
                  <tr key={row.themeSlug} className="text-ivory-200">
                    <td className="py-3 font-sans text-sm text-ivory-50">
                      {row.themeName}
                    </td>
                    <td className="py-3 text-right">{row.views}</td>
                    <td className="py-3 text-right">{row.externalClicks}</td>
                    <td className="py-3 text-right">{row.orders}</td>
                    <td className="py-3 text-right text-ember-400">
                      {formatMoney(row.revenueCents)}
                    </td>
                    <td className="py-3 text-right">{row.conversionRatePct}%</td>
                    <td className="py-3 text-right">
                      {row.publishedArtworksCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* TAB 5: MOCK EMAIL INBOX */}
      {tab === "emails" && (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            {emails.length === 0 ? (
              <div className="art-frame rounded-xl p-6 text-xs text-ivory-400">
                No mock emails captured yet. Complete a test checkout or click
                &quot;Generate Weekly Digest Email Now&quot; in the Digest tab.
              </div>
            ) : (
              emails.map((email) => (
                <button
                  key={email.id}
                  type="button"
                  onClick={() => setSelectedEmailId(email.id)}
                  className={`w-full rounded-lg border p-3.5 text-left transition-colors duration-150 ${
                    activeEmail?.id === email.id
                      ? "border-ember-400/60 bg-obsidian-800"
                      : "border-subtle bg-obsidian-950 hover:border-strong"
                  }`}
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ember-400">
                    {email.category.replace(/_/g, " ")}
                  </p>
                  <p className="mt-1 truncate text-sm font-medium text-ivory-100">
                    {email.subject}
                  </p>
                  <p className="mt-1 text-[11px] text-ivory-400">
                    To: {email.toEmail}
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-8">
            {activeEmail ? (
              <div className="art-frame overflow-hidden rounded-xl">
                <div className="border-b border-subtle bg-obsidian-900 p-4">
                  <p className="font-serif text-xl text-ivory-50">
                    {activeEmail.subject}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-ivory-400">
                    To: {activeEmail.toEmail} ·{" "}
                    {new Date(activeEmail.createdAt).toLocaleString()}
                  </p>
                </div>
                <div
                  className="p-4"
                  dangerouslySetInnerHTML={{ __html: activeEmail.htmlBody }}
                />
                <details className="border-t border-subtle bg-obsidian-950 p-4 text-xs text-ivory-400">
                  <summary className="cursor-pointer font-mono uppercase tracking-[0.14em]">
                    View plain-text version
                  </summary>
                  <pre className="mt-3 whitespace-pre-wrap font-mono text-[11px] text-ivory-300">
                    {activeEmail.textBody}
                  </pre>
                </details>
              </div>
            ) : (
              <div className="art-frame rounded-xl p-10 text-center text-sm text-ivory-400">
                Select an email to inspect its rendered HTML and plain-text
                body.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
