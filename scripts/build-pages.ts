import fs from "fs/promises";
import path from "path";
import { execSync } from "child_process";
import sharp from "sharp";
import {
  DEFAULT_PRODUCT_TEMPLATES,
  DEFAULT_THEMES,
} from "../src/db/seed-data";
import { processUploadedArtwork } from "../src/lib/image-pipeline";
import {
  DEFAULT_STOREFRONT_CONFIG,
  MOOD_DEFINITIONS,
  MOOD_LIST,
} from "../src/lib/moods";

const OUT_DIR = path.join(process.cwd(), "out-pages");
const MEDIA_DIR = path.join(OUT_DIR, "media");
const MOODS_SRC_DIR = path.join(process.cwd(), "public", "moods");
const MOODS_OUT_DIR = path.join(OUT_DIR, "moods");

const DEMO_PIECES = [
  {
    id: "art-1",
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
    external: [
      {
        marketplace: "inprnt",
        label: "Gallery Edition on INPRNT",
        url: "https://www.inprnt.com/",
      },
    ],
  },
  {
    id: "art-2",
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
    external: [
      {
        marketplace: "redbubble",
        label: "Apparel & Cases on Redbubble",
        url: "https://www.redbubble.com/",
      },
    ],
  },
  {
    id: "art-3",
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
    external: [
      {
        marketplace: "inprnt",
        label: "Framed Print on INPRNT",
        url: "https://www.inprnt.com/",
      },
    ],
  },
  {
    id: "art-4",
    slug: "amber-hollow-dusk",
    title: "Amber Hollow Dusk",
    description: "Autumn fog settling over dark timber hills at dusk.",
    themes: ["fall", "unthemed"],
    bg1: "#16100c",
    bg2: "#2c1d13",
    accent: "#c96b3c",
    accent2: "#e8b47c",
    motif: "waves" as const,
    external: [],
  },
  {
    id: "art-5",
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
    external: [
      {
        marketplace: "redbubble",
        label: "Desk Mats on Redbubble",
        url: "https://www.redbubble.com/",
      },
    ],
  },
  {
    id: "art-6",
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
    external: [
      {
        marketplace: "society6",
        label: "Tapestry on Society6",
        url: "https://society6.com/",
      },
    ],
  },
  {
    id: "art-7",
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
    external: [],
  },
  {
    id: "art-8",
    slug: "vernal-night-bloom",
    title: "Vernal Night Bloom",
    description: "Early spring petals opening in damp midnight slate.",
    themes: ["spring", "unthemed"],
    bg1: "#0c1510",
    bg2: "#182b20",
    accent: "#7fb38a",
    accent2: "#d8e6c3",
    motif: "bloom" as const,
    external: [],
  },
  {
    id: "art-9",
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
    external: [],
  },
];

const SEASONAL_RULES = [
  {
    id: "rule-winter",
    themeSlug: "winter",
    label: "Winter Solstice Window (Dec to Feb)",
    startMonthDay: "12-01",
    endMonthDay: "02-28",
  },
  {
    id: "rule-spring",
    themeSlug: "spring",
    label: "Spring Bloom Window (Mar to May)",
    startMonthDay: "03-01",
    endMonthDay: "05-31",
  },
  {
    id: "rule-summer",
    themeSlug: "summer",
    label: "Summer Heat Window (Jun to Aug)",
    startMonthDay: "06-01",
    endMonthDay: "08-31",
  },
  {
    id: "rule-fall",
    themeSlug: "fall",
    label: "Autumn Harvest Window (Sep to Nov)",
    startMonthDay: "09-01",
    endMonthDay: "11-30",
  },
];

async function generateArtPng(
  piece: (typeof DEMO_PIECES)[number]
): Promise<Buffer> {
  const w = 1600;
  const h = 1600;
  let shapeSvg = "";

  if (piece.motif === "moon") {
    shapeSvg = `
      <circle cx="800" cy="540" r="250" fill="${piece.accent}" opacity="0.92"/>
      <circle cx="890" cy="500" r="225" fill="${piece.bg1}"/>
      <path d="M0 1140 L350 820 L670 1050 L1060 720 L1410 1010 L1600 900 L1600 1600 L0 1600 Z" fill="#090b10"/>
      <path d="M0 1280 L450 1010 L890 1210 L1290 960 L1600 1150 L1600 1600 L0 1600 Z" fill="${piece.accent2}" opacity="0.28"/>`;
  } else if (piece.motif === "leaves") {
    shapeSvg = `
      <circle cx="800" cy="680" r="335" fill="${piece.accent}" opacity="0.88"/>
      <path d="M800 305 C1000 555 1105 860 800 1280 C495 860 600 555 800 305 Z" fill="${piece.bg1}" opacity="0.82"/>
      <line x1="800" y1="390" x2="800" y2="1280" stroke="${piece.accent2}" stroke-width="11"/>
      <path d="M0 1295 Q800 1105 1600 1325 L1600 1600 L0 1600 Z" fill="#120b09"/>`;
  } else if (piece.motif === "tower") {
    shapeSvg = `
      <rect x="625" y="250" width="350" height="1180" fill="#0b0a12" stroke="${piece.accent}" stroke-width="5"/>
      <rect x="685" y="320" width="65" height="1020" fill="${piece.accent}" opacity="0.16"/>
      <rect x="845" y="395" width="50" height="930" fill="${piece.accent2}" opacity="0.24"/>
      <circle cx="800" cy="220" r="80" fill="${piece.accent}" opacity="0.85"/>
      <line x1="145" y1="1355" x2="1455" y2="1355" stroke="${piece.accent2}" stroke-width="6" opacity="0.7"/>`;
  } else if (piece.motif === "crown") {
    shapeSvg = `
      <polygon points="800,235 900,715 1295,800 900,885 800,1365 700,885 305,800 700,715" fill="${piece.accent}" opacity="0.9"/>
      <circle cx="800" cy="800" r="175" fill="${piece.bg1}" stroke="${piece.accent2}" stroke-width="9"/>
      <circle cx="800" cy="800" r="70" fill="${piece.accent2}"/>`;
  } else if (piece.motif === "capitol") {
    shapeSvg = `
      <path d="M380 1250 L1220 1250 L1220 1150 L380 1150 Z" fill="${piece.accent}"/>
      <rect x="465" y="770" width="670" height="380" fill="#111015" stroke="${piece.accent2}" stroke-width="6"/>
      <path d="M540 770 A260 260 0 0 1 1060 770 Z" fill="${piece.accent}" opacity="0.82"/>
      <line x1="570" y1="770" x2="570" y2="1150" stroke="${piece.accent2}" stroke-width="11"/>
      <line x1="685" y1="770" x2="685" y2="1150" stroke="${piece.accent2}" stroke-width="11"/>
      <line x1="800" y1="770" x2="800" y2="1150" stroke="${piece.accent2}" stroke-width="11"/>
      <line x1="915" y1="770" x2="915" y2="1150" stroke="${piece.accent2}" stroke-width="11"/>
      <line x1="1030" y1="770" x2="1030" y2="1150" stroke="${piece.accent2}" stroke-width="11"/>`;
  } else if (piece.motif === "bloom") {
    shapeSvg = `
      <circle cx="800" cy="640" r="220" fill="${piece.accent}" opacity="0.72"/>
      <circle cx="640" cy="785" r="175" fill="${piece.accent2}" opacity="0.65"/>
      <circle cx="960" cy="785" r="175" fill="${piece.accent2}" opacity="0.65"/>
      <circle cx="800" cy="755" r="95" fill="${piece.bg1}"/>
      <line x1="800" y1="850" x2="800" y2="1395" stroke="${piece.accent}" stroke-width="12"/>`;
  } else if (piece.motif === "waves") {
    shapeSvg = `
      <circle cx="800" cy="565" r="275" fill="${piece.accent}" opacity="0.9"/>
      <path d="M0 960 Q400 845 800 960 T1600 960 L1600 1600 L0 1600 Z" fill="#140f0c"/>
      <path d="M0 1135 Q400 1030 800 1135 T1600 1135 L1600 1600 L0 1600 Z" fill="${piece.accent2}" opacity="0.32"/>`;
  } else {
    shapeSvg = `
      <rect x="540" y="305" width="520" height="990" fill="#101014" stroke="${piece.accent}" stroke-width="8"/>
      <circle cx="800" cy="625" r="155" fill="none" stroke="${piece.accent2}" stroke-width="10"/>
      <line x1="800" y1="305" x2="800" y2="1295" stroke="${piece.accent}" stroke-width="3" opacity="0.5"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${piece.bg1}"/>
        <stop offset="100%" stop-color="${piece.bg2}"/>
      </linearGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#bg)"/>
    <rect x="65" y="65" width="${w - 130}" height="${h - 130}" fill="none" stroke="rgba(250,247,242,0.14)" stroke-width="3"/>
    ${shapeSvg}
  </svg>`;

  return sharp(Buffer.from(svg, "utf8")).png().toBuffer();
}

function buildSharedRuntimeJs(payloadJson: string): string {
  return `window.__SEIKO_DATA__ = ${payloadJson};
window.__SEIKO_SHARED__ = (() => {
  const DATA = window.__SEIKO_DATA__;
  const CONFIG_KEY = "seikoshop_storefront_config_v2";
  const AB_KEY = "seikoshop_ab_metrics_v1";
  const CART_KEY = "seikoshop_pages_cart_v1";

  const DEFAULT_AB = {
    editorial: { impressions: 0, artClicks: 0, addToCart: 0, partnerClicks: 0, mockOrders: 0 },
    grid: { impressions: 0, artClicks: 0, addToCart: 0, partnerClicks: 0, mockOrders: 0 },
    spotlight: { impressions: 0, artClicks: 0, addToCart: 0, partnerClicks: 0, mockOrders: 0 },
  };

  function hexToRgb(hex) {
    const clean = String(hex || "#000000").replace("#", "").trim();
    const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
    return [
      parseInt(full.slice(0, 2), 16) || 0,
      parseInt(full.slice(2, 4), 16) || 0,
      parseInt(full.slice(4, 6), 16) || 0,
    ].join(" ");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatMoney(cents) {
    return "$" + (cents / 100).toFixed(2);
  }

  function loadConfig() {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(CONFIG_KEY) || "{}") || {};
    } catch {}
    return {
      ...DATA.defaultConfig,
      ...saved,
    };
  }

  function saveConfig(cfg) {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
    } catch {}
  }

  function loadAbMetrics() {
    try {
      const saved = JSON.parse(localStorage.getItem(AB_KEY) || "null");
      if (saved && saved.editorial) return saved;
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_AB));
  }

  function saveAbMetrics(metrics) {
    try {
      localStorage.setItem(AB_KEY, JSON.stringify(metrics));
    } catch {}
  }

  function loadCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY) || "null");
      if (Array.isArray(saved)) return saved;
    } catch {}
    return [];
  }

  function saveCart(cart) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {}
  }

  function parseMonthDay(mmdd) {
    const parts = mmdd.split("-").map(Number);
    return parts[0] * 100 + parts[1];
  }

  function inWindow(dateStr, startMd, endMd) {
    const d = new Date(dateStr + "T12:00:00Z");
    const cur = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    const s = parseMonthDay(startMd);
    const e = parseMonthDay(endMd);
    return s <= e ? cur >= s && cur <= e : cur >= s || cur <= e;
  }

  function getEffectiveDate(cfg) {
    if (cfg.asOfDateOverride && /^\\d{4}-\\d{2}-\\d{2}$/.test(cfg.asOfDateOverride)) {
      return cfg.asOfDateOverride;
    }
    return new Date().toISOString().slice(0, 10);
  }

  function resolveShowcase(cfg) {
    const asOf = getEffectiveDate(cfg);
    const themeBySlug = new Map(DATA.themes.map((t) => [t.slug, t]));
    const active = [];

    if (cfg.pinThemeSlug && themeBySlug.has(cfg.pinThemeSlug)) {
      const t = themeBySlug.get(cfg.pinThemeSlug);
      active.push({
        theme: t,
        reason: "Studio Feature · " + t.name,
        score: 100000,
      });
    }

    for (const r of DATA.rules) {
      if (inWindow(asOf, r.startMonthDay, r.endMonthDay)) {
        const t = themeBySlug.get(r.themeSlug);
        if (t && !active.some((a) => a.theme.slug === t.slug)) {
          active.push({
            theme: t,
            reason: "Seasonal Window · " + r.label,
            score: 10000,
          });
        }
      }
    }

    if (active.length === 0) {
      const ev = themeBySlug.get("unthemed") || DATA.themes[0];
      active.push({ theme: ev, reason: "Evergreen Collection", score: 1000 });
    }

    const scoreMap = new Map(active.map((a) => [a.theme.slug, a.score]));
    let list = DATA.artworks.map((art) => {
      let best = 0;
      let matched = art.themes[0] || "unthemed";
      for (const s of art.themes) {
        const sc = scoreMap.get(s) || 0;
        if (sc > best) {
          best = sc;
          matched = s;
        }
      }
      return { ...art, matchScore: best, matchedThemeSlug: matched };
    });

    if (cfg.filterThemeSlug && cfg.filterThemeSlug !== "all") {
      list = list.filter((a) => a.themes.includes(cfg.filterThemeSlug));
    }

    list.sort((a, b) => b.matchScore - a.matchScore);
    return { asOf, primary: active[0], active, artworks: list };
  }

  function resolveMood(moodSelection, activeThemeSlug) {
    if (moodSelection && moodSelection !== "auto" && DATA.moods[moodSelection]) {
      return DATA.moods[moodSelection];
    }
    if (activeThemeSlug && DATA.moods[activeThemeSlug]) {
      return DATA.moods[activeThemeSlug];
    }
    return DATA.moods["daylight-gallery"];
  }

  function applyMood(mood, assetPrefix) {
    const root = document.documentElement;
    const t = mood.tokens;
    root.setAttribute("data-mood", mood.id);
    root.setAttribute("data-color-scheme", mood.isDark ? "dark" : "light");

    const vars = {
      "--bg-canvas": t.bgCanvas,
      "--bg-canvas-rgb": hexToRgb(t.bgCanvas),
      "--bg-surface": t.bgSurface,
      "--bg-surface-rgb": hexToRgb(t.bgSurface),
      "--bg-surface-alt": t.bgSurfaceAlt,
      "--bg-surface-alt-rgb": hexToRgb(t.bgSurfaceAlt),
      "--bg-surface-hover": t.bgSurfaceHover,
      "--bg-surface-hover-rgb": hexToRgb(t.bgSurfaceHover),
      "--bg-header": t.bgHeader,
      "--text-primary": t.textPrimary,
      "--text-primary-rgb": hexToRgb(t.textPrimary),
      "--text-secondary": t.textSecondary,
      "--text-secondary-rgb": hexToRgb(t.textSecondary),
      "--text-muted": t.textMuted,
      "--text-muted-rgb": hexToRgb(t.textMuted),
      "--accent": t.accent,
      "--accent-rgb": hexToRgb(t.accent),
      "--accent-hover": t.accentHover,
      "--accent-hover-rgb": hexToRgb(t.accentHover),
      "--accent-soft": t.accentSoft,
      "--accent-contrast": t.accentContrast,
      "--accent-contrast-rgb": hexToRgb(t.accentContrast),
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
        ? 'url("' + assetPrefix + "moods/" + mood.backdropFile + '")'
        : "none",
    };

    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  }

  return {
    DATA,
    DEFAULT_AB,
    escapeHtml,
    formatMoney,
    loadConfig,
    saveConfig,
    loadAbMetrics,
    saveAbMetrics,
    loadCart,
    saveCart,
    resolveShowcase,
    resolveMood,
    applyMood,
  };
})();`;
}

function buildStorefrontJs(): string {
  return `(() => {
  const S = window.__SEIKO_SHARED__;
  const DATA = S.DATA;

  const state = {
    config: S.loadConfig(),
    cart: S.loadCart(),
    abMetrics: S.loadAbMetrics(),
    drawerOpen: false,
    modalArtwork: null,
    selectedProductSlug: DATA.products[0].slug,
    checkoutOpen: false,
    checkoutRail: "stripe",
    checkoutOrder: null,
  };

  // Optional one-off URL overrides if shared explicitly
  const params = new URLSearchParams(window.location.search);
  const urlMood = params.get("mood");
  if (urlMood && (urlMood === "auto" || DATA.moods[urlMood])) {
    state.config.mood = urlMood;
  }
  const urlAb = params.get("ab");
  if (urlAb && ["editorial", "grid", "spotlight"].includes(urlAb)) {
    state.config.abVariant = urlAb;
  }
  const urlAsOf = params.get("asOf");
  if (urlAsOf && /^\\d{4}-\\d{2}-\\d{2}$/.test(urlAsOf)) {
    state.config.asOfDateOverride = urlAsOf;
  }
  const urlPin = params.get("pin");
  if (urlPin) state.config.pinThemeSlug = urlPin;

  function trackAb(metric) {
    const v = state.config.abVariant || "editorial";
    if (!state.abMetrics[v]) return;
    state.abMetrics[v][metric] += 1;
    S.saveAbMetrics(state.abMetrics);
  }

  function addToCart(art, productSlug) {
    const prod = DATA.products.find((p) => p.slug === productSlug) || DATA.products[0];
    const existing = state.cart.find((i) => i.artId === art.id && i.productSlug === prod.slug);
    if (existing) existing.quantity += 1;
    else {
      state.cart.push({
        artId: art.id,
        title: art.title,
        previewUrl: art.previewUrl,
        productSlug: prod.slug,
        productLabel: prod.label,
        unitPriceCents: prod.retailPriceCents,
        quantity: 1,
      });
    }
    trackAb("addToCart");
    state.drawerOpen = true;
    S.saveCart(state.cart);
    render();
  }

  function renderThemePillsIfEnabled() {
    if (!state.config.showThemeFilterPills) return "";
    return \`
      <div class="mt-8 flex flex-wrap gap-2">
        <button data-filter-theme="all" class="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors \${state.config.filterThemeSlug === "all" ? "border-accent bg-accent text-accent-contrast" : "border-subtle bg-surface text-ink-secondary hover:border-strong"}">All (\${DATA.artworks.length})</button>
        \${DATA.themes.map((t) => \`
          <button data-filter-theme="\${t.slug}" class="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors \${state.config.filterThemeSlug === t.slug ? "border-accent bg-accent text-accent-contrast" : "border-subtle bg-surface text-ink-secondary hover:border-strong"}">
            <span class="h-2 w-2 rounded-full" style="background:\${t.accentHex}"></span>
            <span>\${S.escapeHtml(t.name)}</span>
          </button>
        \`).join("")}
      </div>\`;
  }

  function renderHero(resolved) {
    const heroArt = resolved.artworks[0] || DATA.artworks[0];
    const theme = resolved.primary.theme;
    const variant = state.config.abVariant || "editorial";

    if (variant === "grid") {
      return \`
        <section class="hero-atmosphere p-7 sm:p-10">
          <div class="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div class="pill-soft inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold">
                <span class="h-2 w-2 rounded-full" style="background:\${theme.accentHex}"></span>
                <span>\${S.escapeHtml(resolved.primary.reason)}</span>
              </div>
              <h1 class="mt-4 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
                \${S.escapeHtml(theme.name)} Print Wall
              </h1>
              <p class="mt-3 max-w-2xl text-base leading-relaxed text-ink-secondary">\${S.escapeHtml(theme.description)}</p>
              \${renderThemePillsIfEnabled()}
            </div>
            <button data-open-art="\${heroArt.id}" class="btn-primary inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold">
              Inspect Featured Piece
            </button>
          </div>
        </section>\`;
    }

    if (variant === "spotlight") {
      return \`
        <section class="hero-atmosphere p-7 sm:p-10">
          <div class="grid items-center gap-8 lg:grid-cols-12">
            <div class="lg:col-span-5">
              <div class="art-frame overflow-hidden rounded-2xl p-3">
                <div class="relative aspect-square overflow-hidden rounded-xl bg-surface-alt">
                  <img src="\${heroArt.previewUrl}" alt="\${S.escapeHtml(heroArt.title)}" class="h-full w-full object-cover" />
                </div>
              </div>
            </div>
            <div class="lg:col-span-7">
              <div class="pill-accent inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold">
                <span>\${S.escapeHtml(resolved.primary.reason)}</span>
              </div>
              <h1 class="mt-5 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
                \${S.escapeHtml(heroArt.title)}
              </h1>
              <p class="mt-3 max-w-xl text-base leading-relaxed text-ink-secondary">\${S.escapeHtml(heroArt.description)}</p>
              <div class="mt-6 grid gap-3 sm:grid-cols-2">
                \${DATA.products.map((p) => \`
                  <button data-quick-buy="\${heroArt.id}:\${p.slug}" class="flex items-center justify-between rounded-xl border border-subtle bg-surface/95 px-4 py-3.5 text-left transition-colors duration-150 hover:border-accent hover:bg-surface">
                    <div>
                      <div class="text-sm font-semibold text-ink">\${S.escapeHtml(p.label)}</div>
                      <div class="text-xs text-ink-muted">\${S.escapeHtml(p.dimensionsLabel)}</div>
                    </div>
                    <span class="text-sm font-bold tabular-nums text-accent">\${S.formatMoney(p.retailPriceCents)}</span>
                  </button>
                \`).join("")}
              </div>
              <p class="mt-4 text-xs font-medium text-ink-muted">Select any format to add directly to your Collector Bag · Watermarked web preview</p>
            </div>
          </div>
        </section>\`;
    }

    // Variant A: Editorial Split (default)
    return \`
      <section class="hero-atmosphere p-7 sm:p-11">
        <div class="grid items-center gap-10 lg:grid-cols-12">
          <div class="lg:col-span-6">
            <div class="pill-soft inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold">
              <span class="h-2 w-2 rounded-full" style="background:\${theme.accentHex}"></span>
              <span>\${S.escapeHtml(resolved.primary.reason)}</span>
            </div>
            <h1 class="mt-5 font-display text-5xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-6xl">
              \${S.escapeHtml(theme.name)}
            </h1>
            <p class="mt-5 max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">\${S.escapeHtml(theme.description)}</p>
            <div class="mt-8 flex flex-wrap items-center gap-3">
              <button data-open-art="\${heroArt.id}" class="btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold active:scale-[0.99]">
                Inspect Featured Piece
              </button>
              <a href="#gallery" class="btn-secondary inline-flex items-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold">
                Explore Gallery
              </a>
            </div>
            \${renderThemePillsIfEnabled()}
          </div>
          <div class="lg:col-span-6">
            <button data-open-art="\${heroArt.id}" class="art-frame group block w-full overflow-hidden rounded-2xl p-4 text-left transition-transform duration-200 ease-out hover:-translate-y-0.5">
              <div class="relative aspect-square overflow-hidden rounded-xl bg-surface-alt">
                <img src="\${heroArt.previewUrl}" alt="\${S.escapeHtml(heroArt.title)}" class="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]" />
                <div class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-5">
                  <div class="flex items-end justify-between gap-4">
                    <div>
                      <p class="text-xs font-semibold tracking-wide text-amber-200">Featured Plate</p>
                      <h2 class="mt-0.5 font-display text-2xl font-semibold text-white">\${S.escapeHtml(heroArt.title)}</h2>
                    </div>
                    <span class="rounded-full bg-black/50 px-3 py-1 text-sm font-semibold tabular-nums text-white backdrop-blur-sm">From $6.00</span>
                  </div>
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>\`;
  }

  function render() {
    const resolved = S.resolveShowcase(state.config);
    const activeThemeSlug = state.config.pinThemeSlug || resolved.primary.theme.slug;
    const activeMood = S.resolveMood(state.config.mood, activeThemeSlug);
    S.applyMood(activeMood, "./");

    const cartCount = state.cart.reduce((s, i) => s + i.quantity, 0);
    const subtotal = state.cart.reduce((s, i) => s + i.unitPriceCents * i.quantity, 0);
    const gridCols = state.config.abVariant === "grid" ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3";

    const root = document.getElementById("app");
    root.innerHTML = \`
      <!-- Sticky Header (Clean, zero dev clutter) -->
      <header class="site-header sticky top-0 z-40 backdrop-blur-md">
        <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="./" class="flex items-center gap-2.5">
            <img src="./moods/seikoshop-mark.webp" alt="" width="32" height="32" class="h-8 w-8 rounded-lg border border-subtle object-cover shadow-sm" />
            <div class="flex items-baseline gap-2.5">
              <span class="font-display text-2xl font-semibold tracking-tight text-ink">SeikoShop</span>
              <span class="hidden text-xs font-semibold tracking-wide text-ink-muted sm:inline">Print Atelier</span>
            </div>
          </a>
          <div class="flex items-center gap-2.5">
            \${state.config.showMockPaymentsBadge ? \`
              <span class="pill-accent hidden rounded-full px-3 py-1 text-xs font-semibold sm:inline-block">Mock Payments</span>
            \` : ""}
            <a href="./admin.html" class="btn-secondary rounded-xl px-3.5 py-2 text-sm font-medium">
              Admin
            </a>
            <button id="open-bag" class="btn-secondary flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold">
              <span>Bag</span>
              <span class="tabular-nums text-accent">\${cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      <!-- Main Exhibition -->
      <main class="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
        \${renderHero(resolved)}

        <section id="gallery" class="pt-14">
          <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Rotation as of \${S.escapeHtml(resolved.asOf)} · \${resolved.artworks.length} piece(s)
              </p>
              <h2 class="mt-1.5 font-display text-3xl font-semibold tracking-tight text-ink">Now Hanging in the Gallery</h2>
            </div>
            <p class="max-w-md text-sm leading-relaxed text-ink-secondary">
              Previews are resized and watermarked via Sharp. Click any artwork to inspect Printful formats, partner marketplace links, or test checkout.
            </p>
          </div>

          <div class="mt-9 grid gap-7 \${gridCols}">
            \${resolved.artworks.map((art) => \`
              <button data-open-art="\${art.id}" class="art-frame group flex flex-col overflow-hidden rounded-2xl p-3.5 text-left transition-transform duration-200 ease-out hover:-translate-y-0.5">
                <div class="relative aspect-square w-full overflow-hidden rounded-xl bg-surface-alt">
                  <img src="\${art.previewUrl}" alt="\${S.escapeHtml(art.title)}" class="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]" />
                  \${state.config.showCardThemeTags ? \`
                    <div class="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      \${art.themes.map((slug) => \`
                        <span class="rounded-full border border-subtle px-2.5 py-0.5 text-xs font-semibold backdrop-blur-sm" style="background:var(--badge-bg);color:var(--badge-text)">\${S.escapeHtml(slug)}</span>
                      \`).join("")}
                    </div>
                  \` : ""}
                </div>
                <div class="flex w-full flex-1 flex-col justify-between px-1.5 pb-1 pt-4">
                  <div>
                    <h3 class="font-display text-xl font-semibold tracking-tight text-ink transition-colors group-hover:text-accent">\${S.escapeHtml(art.title)}</h3>
                    <p class="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-secondary">\${S.escapeHtml(art.description)}</p>
                  </div>
                  <div class="mt-4 flex items-center justify-between border-t border-subtle pt-3">
                    <span class="text-xs font-medium text-ink-muted">4 formats\${art.external.length ? " · +" + art.external.length + " partner" : ""}</span>
                    <span class="text-sm font-bold tabular-nums text-accent">From $6.00</span>
                  </div>
                </div>
              </button>
            \`).join("")}
          </div>
        </section>
      </main>

      <!-- Clean Footer -->
      <footer class="border-t border-subtle bg-surface/80 py-10">
        <div class="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-sm text-ink-muted sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div class="flex flex-wrap items-center gap-3">
            <span class="font-display text-lg font-semibold text-ink">SeikoShop</span>
            <span>Archival prints &amp; matte vinyl stickers fulfilled via Printful &amp; partner marketplaces.</span>
          </div>
          <div class="flex items-center gap-3 text-xs font-semibold">
            <span>Mood: \${S.escapeHtml(activeMood.name)}</span>
            <a href="./admin.html" class="rounded-full border border-subtle bg-surface-alt px-3 py-1 text-ink-secondary hover:border-strong hover:text-ink">Admin Controls</a>
          </div>
        </div>
      </footer>

      <!-- Artwork Detail Modal -->
      \${state.modalArtwork ? \`
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div class="art-frame max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl p-6 sm:p-8">
            <div class="flex items-start justify-between gap-4 border-b border-subtle pb-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider text-accent">\${S.escapeHtml(state.modalArtwork.themes.join(" · "))}</p>
                <h2 class="mt-1 font-display text-3xl font-semibold text-ink">\${S.escapeHtml(state.modalArtwork.title)}</h2>
              </div>
              <button id="close-art-modal" class="btn-secondary rounded-xl px-3.5 py-1.5 text-sm font-semibold">Close</button>
            </div>
            <div class="mt-6 grid gap-8 md:grid-cols-12">
              <div class="md:col-span-6">
                <img src="\${state.modalArtwork.previewUrl}" alt="\${S.escapeHtml(state.modalArtwork.title)}" class="w-full rounded-xl border border-subtle" />
                <p class="mt-3 text-xs font-medium text-ink-muted">Watermarked web preview · Master ships clean at 300 DPI.</p>
              </div>
              <div class="md:col-span-6">
                <p class="text-base leading-relaxed text-ink-secondary">\${S.escapeHtml(state.modalArtwork.description)}</p>
                <h3 class="mt-6 text-xs font-bold uppercase tracking-wider text-ink-muted">Direct Studio Editions (Printful US)</h3>
                <div class="mt-3 space-y-2.5">
                  \${DATA.products.map((p) => \`
                    <button data-select-product="\${p.slug}" class="flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors \${state.selectedProductSlug === p.slug ? "border-accent bg-accent/10 text-ink" : "border-subtle bg-surface-alt/60 text-ink-secondary hover:border-strong"}">
                      <div>
                        <div class="text-sm font-semibold text-ink">\${S.escapeHtml(p.label)}</div>
                        <div class="text-xs text-ink-muted">\${S.escapeHtml(p.dimensionsLabel)}</div>
                      </div>
                      <span class="text-sm font-bold tabular-nums text-accent">\${S.formatMoney(p.retailPriceCents)}</span>
                    </button>
                  \`).join("")}
                </div>
                <button id="modal-add-bag" class="btn-accent mt-5 w-full rounded-xl px-4 py-3.5 text-sm font-semibold">
                  Add Selected Format to Bag
                </button>
                \${state.modalArtwork.external.length ? \`
                  <div class="mt-6 border-t border-subtle pt-4">
                    <p class="text-xs font-bold uppercase tracking-wider text-ink-muted">Partner Marketplaces</p>
                    <div class="mt-2.5 space-y-2">
                      \${state.modalArtwork.external.map((ex) => \`
                        <a href="\${ex.url}" target="_blank" rel="noopener noreferrer" data-partner-click="1" class="btn-secondary flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium">
                          <span>\${S.escapeHtml(ex.label)}</span>
                          <span class="text-xs font-semibold uppercase text-ink-muted">\${S.escapeHtml(ex.marketplace)}</span>
                        </a>
                      \`).join("")}
                    </div>
                  </div>
                \` : ""}
              </div>
            </div>
          </div>
        </div>
      \` : ""}

      <!-- Collector Bag Drawer -->
      \${state.drawerOpen ? \`
        <div class="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <aside class="flex h-[100dvh] w-full max-w-md flex-col border-l border-subtle bg-surface">
            <div class="flex items-center justify-between border-b border-subtle px-6 py-5">
              <h2 class="font-display text-xl font-semibold text-ink">Collector Bag (\${cartCount})</h2>
              <button id="close-bag" class="btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold">Close</button>
            </div>
            <div class="flex-1 overflow-y-auto px-6 py-5">
              \${state.cart.length === 0 ? \`
                <p class="text-sm text-ink-secondary">Your bag is empty.</p>
              \` : state.cart.map((item, idx) => \`
                <div class="mb-3 flex gap-3.5 rounded-xl border border-subtle bg-surface-alt/60 p-3.5">
                  <img src="\${item.previewUrl}" alt="\${S.escapeHtml(item.title)}" class="h-16 w-16 rounded-lg object-cover" />
                  <div class="flex-1">
                    <div class="font-display text-base font-semibold text-ink">\${S.escapeHtml(item.title)}</div>
                    <div class="text-xs text-ink-secondary">\${S.escapeHtml(item.productLabel)} x \${item.quantity}</div>
                    <div class="mt-1.5 flex items-center justify-between">
                      <span class="text-sm font-bold tabular-nums text-accent">\${S.formatMoney(item.unitPriceCents * item.quantity)}</span>
                      <button data-remove-cart="\${idx}" class="text-xs font-semibold text-red-500 hover:underline">Remove</button>
                    </div>
                  </div>
                </div>
              \`).join("")}
            </div>
            \${state.cart.length > 0 ? \`
              <div class="border-t border-subtle bg-surface-alt/50 p-6">
                <div class="flex justify-between text-base font-semibold text-ink"><span>Subtotal</span><span class="tabular-nums text-accent">\${S.formatMoney(subtotal)}</span></div>
                <p class="mt-1 text-xs text-ink-muted">Simulated checkout · Zero real charges</p>
                <div class="mt-4 grid gap-2.5">
                  <button data-start-checkout="stripe" class="btn-primary w-full rounded-xl py-3 text-sm font-semibold">Checkout with Stripe</button>
                  <button data-start-checkout="paypal" class="btn-secondary w-full rounded-xl py-3 text-sm font-semibold">Checkout with PayPal</button>
                </div>
              </div>
            \` : ""}
          </aside>
        </div>
      \` : ""}

      <!-- Mock Checkout Modal -->
      \${state.checkoutOpen ? \`
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div class="art-frame w-full max-w-lg rounded-2xl p-6 sm:p-8">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-bold uppercase tracking-wider text-accent">Simulated \${state.checkoutRail.toUpperCase()} Gateway</p>
                <h2 class="mt-1 font-display text-2xl font-semibold text-ink">\${state.checkoutOrder ? "Test Order Confirmed" : "Approve Test Payment"}</h2>
              </div>
              <button id="close-checkout" class="btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold">Close</button>
            </div>
            \${state.checkoutOrder ? \`
              <div class="mt-5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-sm text-ink">
                <p class="font-semibold text-emerald-700 dark:text-emerald-300">Order \${state.checkoutOrder.orderNumber} · POD \${state.checkoutOrder.podId}</p>
                <p class="mt-2 text-ink-secondary">Simulated \${state.checkoutOrder.rail.toUpperCase()} payment succeeded and logged in Admin A/B metrics for variant <strong>\${state.config.abVariant}</strong>.</p>
              </div>
            \` : \`
              <p class="mt-3 text-sm text-ink-secondary">Preview test mode active. No card or PayPal account is charged.</p>
              <div class="mt-4 rounded-xl border border-subtle bg-surface-alt/70 p-4 text-sm">
                <div class="flex justify-between text-ink-secondary"><span>Subtotal</span><span class="tabular-nums">\${S.formatMoney(subtotal)}</span></div>
                <div class="mt-1.5 flex justify-between text-ink-muted"><span>US Printful Standard (Test)</span><span class="tabular-nums">$4.99</span></div>
                <div class="mt-2.5 flex justify-between border-t border-subtle pt-2.5 font-bold text-ink"><span>Total</span><span class="tabular-nums text-accent">\${S.formatMoney(subtotal + 499)}</span></div>
              </div>
              <button id="approve-mock-order" class="btn-accent mt-5 w-full rounded-xl py-3.5 text-sm font-semibold">Approve Test \${state.checkoutRail.toUpperCase()} Order</button>
            \`}
          </div>
        </div>
      \` : ""}
    \`;

    bindEvents();
  }

  function bindEvents() {
    document.querySelectorAll("[data-filter-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.config.filterThemeSlug = btn.getAttribute("data-filter-theme");
        S.saveConfig(state.config);
        render();
      });
    });

    document.querySelectorAll("[data-open-art]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-open-art");
        state.modalArtwork = DATA.artworks.find((a) => a.id === id) || null;
        if (state.modalArtwork) trackAb("artClicks");
        render();
      });
    });

    document.querySelectorAll("[data-quick-buy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [artId, prodSlug] = btn.getAttribute("data-quick-buy").split(":");
        const art = DATA.artworks.find((a) => a.id === artId);
        if (art) addToCart(art, prodSlug);
      });
    });

    const closeModal = document.getElementById("close-art-modal");
    if (closeModal) closeModal.addEventListener("click", () => { state.modalArtwork = null; render(); });

    document.querySelectorAll("[data-select-product]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedProductSlug = btn.getAttribute("data-select-product");
        render();
      });
    });

    const addBtn = document.getElementById("modal-add-bag");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        if (state.modalArtwork) {
          addToCart(state.modalArtwork, state.selectedProductSlug);
          state.modalArtwork = null;
          render();
        }
      });
    }

    document.querySelectorAll("[data-partner-click]").forEach((link) => {
      link.addEventListener("click", () => trackAb("partnerClicks"));
    });

    const openBag = document.getElementById("open-bag");
    if (openBag) openBag.addEventListener("click", () => { state.drawerOpen = true; render(); });

    const closeBag = document.getElementById("close-bag");
    if (closeBag) closeBag.addEventListener("click", () => { state.drawerOpen = false; render(); });

    document.querySelectorAll("[data-remove-cart]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-remove-cart"));
        state.cart.splice(idx, 1);
        S.saveCart(state.cart);
        render();
      });
    });

    document.querySelectorAll("[data-start-checkout]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.checkoutRail = btn.getAttribute("data-start-checkout");
        state.drawerOpen = false;
        state.checkoutOrder = null;
        state.checkoutOpen = true;
        render();
      });
    });

    const closeCheckout = document.getElementById("close-checkout");
    if (closeCheckout) closeCheckout.addEventListener("click", () => { state.checkoutOpen = false; render(); });

    const approveBtn = document.getElementById("approve-mock-order");
    if (approveBtn) {
      approveBtn.addEventListener("click", () => {
        const num = "SK-" + String(Date.now()).slice(-6);
        state.checkoutOrder = {
          orderNumber: num,
          podId: "PF-MOCK-" + num,
          rail: state.checkoutRail,
        };
        state.cart = [];
        trackAb("mockOrders");
        S.saveCart(state.cart);
        render();
      });
    }
  }

  trackAb("impressions");
  render();
})();`;
}

function buildAdminJs(): string {
  return `(() => {
  const S = window.__SEIKO_SHARED__;
  const DATA = S.DATA;

  const state = {
    config: S.loadConfig(),
    abMetrics: S.loadAbMetrics(),
    savedBanner: "",
  };

  function updateConfig(patch, message) {
    state.config = { ...state.config, ...patch };
    S.saveConfig(state.config);
    state.savedBanner = message || "Saved! Refresh the main storefront page to see your changes live.";
    render();
  }

  function renderMoodCard(m) {
    const selected = state.config.mood === m.id;
    return \`
      <button data-mood="\${m.id}" class="group overflow-hidden rounded-2xl border text-left transition-all duration-150 \${selected ? "border-accent ring-2 ring-accent/30" : "border-subtle hover:border-strong"}">
        <div class="relative h-20 w-full overflow-hidden border-b border-subtle" style="background:\${m.swatches[0]}">
          \${m.backdropFile ? \`<img src="./moods/\${m.backdropFile}" alt="" class="h-full w-full object-cover" />\` : ""}
          <div class="absolute bottom-2 left-2.5 flex items-center gap-1.5">
            \${m.swatches.map((hex) => \`<span class="h-3.5 w-3.5 rounded-full border border-black/20 shadow-sm" style="background:\${hex}"></span>\`).join("")}
          </div>
        </div>
        <div class="bg-surface p-3.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-display text-base font-semibold text-ink">\${S.escapeHtml(m.name)}</span>
            <span class="rounded-full bg-surface-alt px-2 py-0.5 text-[11px] font-semibold text-ink-muted">\${S.escapeHtml(m.shortLabel)}</span>
          </div>
          <p class="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">\${S.escapeHtml(m.description)}</p>
        </div>
      </button>\`;
  }

  function render() {
    const resolved = S.resolveShowcase(state.config);
    const activeThemeSlug = state.config.pinThemeSlug || resolved.primary.theme.slug;
    const activeMood = S.resolveMood(state.config.mood, activeThemeSlug);
    S.applyMood(activeMood, "./");

    const baseMoods = DATA.moodList.filter((m) => m.category === "base");
    const seasonalMoods = DATA.moodList.filter((m) => m.category === "seasonal");
    const thematicMoods = DATA.moodList.filter((m) => m.category === "thematic");

    const root = document.getElementById("admin-app");
    root.innerHTML = \`
      <header class="site-header sticky top-0 z-40 backdrop-blur-md">
        <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div class="flex items-center gap-2.5">
            <img src="./moods/seikoshop-mark.webp" alt="" width="32" height="32" class="h-8 w-8 rounded-lg border border-subtle object-cover shadow-sm" />
            <div>
              <span class="font-display text-2xl font-semibold tracking-tight text-ink">SeikoShop Admin</span>
              <span class="ml-2 hidden text-xs font-semibold text-ink-muted sm:inline">Storefront Controls</span>
            </div>
          </div>
          <div class="flex items-center gap-2.5">
            <button id="reset-defaults" class="btn-secondary rounded-xl px-3.5 py-2 text-xs font-semibold">Reset Defaults</button>
            <a href="./" class="btn-primary rounded-xl px-4 py-2 text-sm font-semibold">Open Main Page</a>
          </div>
        </div>
      </header>

      <main class="mx-auto max-w-7xl space-y-8 px-4 pb-24 pt-8 sm:px-6 lg:px-8">
        <div>
          <p class="text-xs font-bold uppercase tracking-wider text-accent">Live Storefront Configuration</p>
          <h1 class="mt-1 font-display text-4xl font-semibold tracking-tight text-ink">Mood, Merchandising &amp; Preview Controls</h1>
          <p class="mt-2 max-w-2xl text-base text-ink-secondary">
            Every setting saved here persists in your browser and updates the main storefront page immediately when you refresh it.
          </p>
        </div>

        \${state.savedBanner ? \`
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-accent/10 px-5 py-3.5 text-sm font-medium text-ink">
            <span>\${S.escapeHtml(state.savedBanner)}</span>
            <a href="./" class="font-semibold text-accent underline underline-offset-4">View Main Page &rarr;</a>
          </div>
        \` : ""}

        <!-- 1. MOOD & THEMATIC APPEARANCE SELECTOR -->
        <section class="art-frame rounded-2xl p-6 sm:p-7">
          <div class="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 class="font-display text-2xl font-semibold text-ink">Mood &amp; Thematic Visual Selector</h2>
              <p class="mt-1 text-sm text-ink-secondary">
                Choose a light gallery mood, warm linen, dark obsidian, or a dedicated seasonal / meta-tag thematic configuration with custom atmospheric artwork.
              </p>
            </div>
            <span class="pill-soft rounded-full px-3.5 py-1.5 text-xs font-semibold">
              Active on Storefront: \${S.escapeHtml(activeMood.name)}
            </span>
          </div>

          <div class="mt-5">
            <button data-mood="auto" class="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors \${state.config.mood === "auto" ? "border-accent bg-accent/10" : "border-subtle bg-surface-alt/60 hover:border-strong"}">
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-display text-lg font-semibold text-ink">Auto · Match Active Season or Pinned Theme</span>
                  \${state.config.mood === "auto" ? \`<span class="pill-accent rounded-full px-2.5 py-0.5 text-xs font-semibold">Selected</span>\` : ""}
                </div>
                <p class="mt-1 text-sm text-ink-secondary">
                  Automatically applies the seasonal or meta-tag mood matching your active Date Travel date or Pinned Theme (currently <strong>\${S.escapeHtml(resolved.primary.theme.name)}</strong>).
                </p>
              </div>
            </button>
          </div>

          <div class="mt-6">
            <p class="text-xs font-bold uppercase tracking-wider text-ink-muted">Core Gallery Moods (Light, Warm &amp; Dark)</p>
            <div class="mt-3 grid gap-4 sm:grid-cols-3">
              \${baseMoods.map(renderMoodCard).join("")}
            </div>
          </div>

          <div class="mt-7">
            <p class="text-xs font-bold uppercase tracking-wider text-ink-muted">Seasonal Thematic Configurations</p>
            <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              \${seasonalMoods.map(renderMoodCard).join("")}
            </div>
          </div>

          <div class="mt-7">
            <p class="text-xs font-bold uppercase tracking-wider text-ink-muted">Meta-Tag Theme Configurations</p>
            <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              \${thematicMoods.map(renderMoodCard).join("")}
            </div>
          </div>
        </section>

        <!-- 2. LAYOUT VARIANT, DATE TRAVEL & OVERRIDE -->
        <div class="grid gap-6 lg:grid-cols-2">
          <section class="art-frame rounded-2xl p-6">
            <h2 class="font-display text-2xl font-semibold text-ink">A/B Layout Variant &amp; Date Travel</h2>
            <p class="mt-1 text-sm text-ink-secondary">
              Moved off the storefront top bar. Control the layout experiment, simulated calendar season, and pinned theme override.
            </p>

            <div class="mt-5">
              <p class="text-xs font-bold uppercase tracking-wider text-ink-muted">A/B Test Variant</p>
              <div class="mt-2.5 flex flex-wrap gap-2">
                \${[
                  ["editorial", "A · Editorial Split"],
                  ["grid", "B · Grid-First"],
                  ["spotlight", "C · Spotlight Buy"],
                ].map(([id, label]) => \`
                  <button data-ab="\${id}" class="rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors \${state.config.abVariant === id ? "border-accent bg-accent text-accent-contrast" : "border-subtle bg-surface-alt text-ink-secondary hover:border-strong"}">\${label}</button>
                \`).join("")}
              </div>
            </div>

            <div class="mt-6">
              <p class="text-xs font-bold uppercase tracking-wider text-ink-muted">Date Travel Presets</p>
              <div class="mt-2.5 flex flex-wrap gap-2">
                \${[
                  ["", "Live Today"],
                  ["2027-01-15", "Jan (Winter)"],
                  ["2027-04-15", "Apr (Spring)"],
                  ["2027-07-15", "Jul (Summer)"],
                  ["2027-10-15", "Oct (Fall)"],
                ].map(([d, label]) => \`
                  <button data-asof="\${d}" class="rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors \${state.config.asOfDateOverride === d && !state.config.pinThemeSlug ? "border-accent bg-accent/15 text-ink" : "border-subtle bg-surface-alt text-ink-secondary hover:border-strong"}">\${label}</button>
                \`).join("")}
              </div>

              <div class="mt-4 grid gap-3 sm:grid-cols-2">
                <label class="block">
                  <span class="text-xs font-semibold text-ink-muted">Custom Date</span>
                  <input id="custom-date" type="date" value="\${S.escapeHtml(state.config.asOfDateOverride)}" class="mt-1 w-full rounded-xl border border-subtle bg-surface-alt px-3 py-2 text-sm text-ink" />
                </label>
                <label class="block">
                  <span class="text-xs font-semibold text-ink-muted">Pin Theme Override</span>
                  <select id="override-select" class="mt-1 w-full rounded-xl border border-subtle bg-surface-alt px-3 py-2 text-sm text-ink">
                    <option value="">No Override (Seasonal Schedule)</option>
                    \${DATA.themes.map((t) => \`<option value="\${t.slug}" \${state.config.pinThemeSlug === t.slug ? "selected" : ""}>Pin: \${S.escapeHtml(t.name)}</option>\`).join("")}
                  </select>
                </label>
              </div>
            </div>
          </section>

          <!-- 3. COLLECTION FILTER, CARD TAGS & MOCK PAYMENTS CONTROL -->
          <section class="art-frame rounded-2xl p-6">
            <h2 class="font-display text-2xl font-semibold text-ink">Collection Filter, Card Tags &amp; Payment Mode</h2>
            <p class="mt-1 text-sm text-ink-secondary">
              Moved off the storefront header, hero pills, and gallery cards so buyers see a clean gallery by default.
            </p>

            <div class="mt-5">
              <p class="text-xs font-bold uppercase tracking-wider text-ink-muted">Active Collection Filter on Main Page</p>
              <div class="mt-2.5 flex flex-wrap gap-2">
                <button data-filter-theme="all" class="rounded-full border px-3.5 py-1.5 text-xs font-semibold \${state.config.filterThemeSlug === "all" ? "border-accent bg-accent text-accent-contrast" : "border-subtle bg-surface-alt text-ink-secondary hover:border-strong"}">All (\${DATA.artworks.length})</button>
                \${DATA.themes.map((t) => \`
                  <button data-filter-theme="\${t.slug}" class="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold \${state.config.filterThemeSlug === t.slug ? "border-accent bg-accent text-accent-contrast" : "border-subtle bg-surface-alt text-ink-secondary hover:border-strong"}">
                    <span class="h-2 w-2 rounded-full" style="background:\${t.accentHex}"></span>
                    <span>\${S.escapeHtml(t.name)}</span>
                  </button>
                \`).join("")}
              </div>
            </div>

            <div class="mt-6 space-y-3 border-t border-subtle pt-5">
              \${[
                {
                  id: "toggle-mock-payments",
                  key: "showMockPaymentsBadge",
                  title: "Show \\"Mock Payments\\" Badge in Header",
                  desc: "Payment gateway is currently in Mock Test Mode (zero real charges). Hidden from main header by default.",
                  checked: Boolean(state.config.showMockPaymentsBadge),
                },
                {
                  id: "toggle-card-tags",
                  key: "showCardThemeTags",
                  title: "Show Meta-Tag Badges on Gallery Cards",
                  desc: "Displays theme tags (e.g. Winter, Fantasy, Dystopian) over top-left of card images.",
                  checked: Boolean(state.config.showCardThemeTags),
                },
                {
                  id: "toggle-hero-pills",
                  key: "showThemeFilterPills",
                  title: "Show Theme Filter Pills in Hero",
                  desc: "Shows the theme filter buttons directly underneath the main hero CTA buttons.",
                  checked: Boolean(state.config.showThemeFilterPills),
                },
              ].map((t) => \`
                <button
                  id="\${t.id}"
                  type="button"
                  role="switch"
                  aria-checked="\${t.checked ? "true" : "false"}"
                  data-toggle="\${t.key}"
                  class="flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border p-3.5 text-left transition-colors \${t.checked ? "border-accent bg-accent/10" : "border-subtle bg-surface-alt/60 hover:border-strong"}"
                >
                  <div>
                    <div class="text-sm font-semibold text-ink">\${t.title}</div>
                    <div class="mt-0.5 text-xs text-ink-secondary">\${t.desc}</div>
                  </div>
                  <span class="flex shrink-0 items-center gap-2">
                    <span class="text-xs font-semibold \${t.checked ? "text-accent" : "text-ink-muted"}">\${t.checked ? "Visible" : "Hidden"}</span>
                    <span class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors \${t.checked ? "bg-accent" : "bg-surface-hover border border-subtle"}">
                      <span class="inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform \${t.checked ? "translate-x-6" : "translate-x-1"}"></span>
                    </span>
                  </span>
                </button>
              \`).join("")}
            </div>
          </section>
        </div>

        <!-- 4. A/B METRICS TELEMETRY -->
        <section class="art-frame rounded-2xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="font-display text-2xl font-semibold text-ink">A/B Experiment Metrics</h2>
              <p class="mt-1 text-sm text-ink-secondary">Live browser telemetry recorded as visitors interact with the main storefront.</p>
            </div>
            <button id="reset-ab" class="btn-secondary rounded-xl px-3.5 py-2 text-xs font-semibold">Reset Counters</button>
          </div>
          <div class="mt-5 grid gap-4 sm:grid-cols-3">
            \${["editorial", "grid", "spotlight"].map((v) => {
              const m = state.abMetrics[v] || { impressions: 0, artClicks: 0, addToCart: 0, partnerClicks: 0, mockOrders: 0 };
              const ctr = m.impressions ? ((m.artClicks / m.impressions) * 100).toFixed(1) : "0.0";
              const atc = m.impressions ? ((m.addToCart / m.impressions) * 100).toFixed(1) : "0.0";
              return \`
                <div class="rounded-xl border \${state.config.abVariant === v ? "border-accent bg-accent/10" : "border-subtle bg-surface-alt/50"} p-4">
                  <div class="flex items-center justify-between text-sm">
                    <strong class="font-display text-base uppercase text-ink">\${v}</strong>
                    <span class="text-xs font-bold tabular-nums text-accent">CTR \${ctr}% · ATC \${atc}%</span>
                  </div>
                  <div class="mt-3 grid grid-cols-5 gap-1 text-center text-xs text-ink-muted">
                    <div><div class="text-base font-bold tabular-nums text-ink">\${m.impressions}</div>Imp</div>
                    <div><div class="text-base font-bold tabular-nums text-ink">\${m.artClicks}</div>Clicks</div>
                    <div><div class="text-base font-bold tabular-nums text-ink">\${m.addToCart}</div>Bag</div>
                    <div><div class="text-base font-bold tabular-nums text-ink">\${m.partnerClicks}</div>Ext</div>
                    <div><div class="text-base font-bold tabular-nums text-accent">\${m.mockOrders}</div>Ord</div>
                  </div>
                </div>\`;
            }).join("")}
          </div>
        </section>
      </main>
    \`;

    bindEvents();
  }

  function bindEvents() {
    document.querySelectorAll("[data-mood]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mood = btn.getAttribute("data-mood");
        updateConfig({ mood }, "Mood updated. Refresh the main storefront page to see it live.");
      });
    });

    document.querySelectorAll("[data-ab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        updateConfig({ abVariant: btn.getAttribute("data-ab") }, "A/B layout variant saved. Refresh the main page to view it.");
      });
    });

    document.querySelectorAll("[data-asof]").forEach((btn) => {
      btn.addEventListener("click", () => {
        updateConfig({ asOfDateOverride: btn.getAttribute("data-asof"), pinThemeSlug: "" }, "Date travel setting saved. Refresh the main page to view the seasonal rotation.");
      });
    });

    const dateInput = document.getElementById("custom-date");
    if (dateInput) {
      dateInput.addEventListener("change", (e) => {
        updateConfig({ asOfDateOverride: e.target.value }, "Custom date saved. Refresh the main page to apply.");
      });
    }

    const overrideEl = document.getElementById("override-select");
    if (overrideEl) {
      overrideEl.addEventListener("change", (e) => {
        updateConfig({ pinThemeSlug: e.target.value }, "Theme override saved. Refresh the main page to apply.");
      });
    }

    document.querySelectorAll("[data-filter-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        updateConfig({ filterThemeSlug: btn.getAttribute("data-filter-theme") }, "Collection filter saved. Refresh the main page to apply.");
      });
    });

    document.querySelectorAll("[data-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-toggle");
        const nextVal = !Boolean(state.config[key]);
        updateConfig({ [key]: nextVal }, "Display setting saved. Refresh the main page to apply.");
      });
    });

    const resetAb = document.getElementById("reset-ab");
    if (resetAb) {
      resetAb.addEventListener("click", () => {
        state.abMetrics = JSON.parse(JSON.stringify(S.DEFAULT_AB));
        S.saveAbMetrics(state.abMetrics);
        state.savedBanner = "A/B metrics reset to zero.";
        render();
      });
    }

    const resetDefaults = document.getElementById("reset-defaults");
    if (resetDefaults) {
      resetDefaults.addEventListener("click", () => {
        updateConfig({ ...DATA.defaultConfig }, "Reset all storefront controls to clean defaults.");
      });
    }
  }

  render();
})();`;
}

function buildHtmlDocument(opts: {
  title: string;
  mountId: string;
  scriptFile: string;
}): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>${opts.title}</title>
  <link rel="icon" href="./moods/seikoshop-mark.webp" type="image/webp" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Fraunces:opsz,SOFT,wght@9..144,100,400..700&family=Nunito:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --font-display: 'Fraunces', Georgia, serif;
      --font-serif: 'Fraunces', Georgia, serif;
      --font-sans: 'Nunito', system-ui, -apple-system, sans-serif;
      --font-mono: 'DM Mono', ui-monospace, monospace;
    }
  </style>
  <link rel="stylesheet" href="./styles.css" />
</head>
<body class="gallery-backdrop min-h-screen bg-canvas font-sans text-ink antialiased">
  <div id="${opts.mountId}"></div>
  <script src="./shared.js" defer></script>
  <script src="./${opts.scriptFile}" defer></script>
</body>
</html>`;
}

async function main() {
  await fs.rm(OUT_DIR, { recursive: true, force: true });
  await fs.mkdir(MEDIA_DIR, { recursive: true });
  await fs.mkdir(MOODS_OUT_DIR, { recursive: true });
  await fs.mkdir(path.join(OUT_DIR, "admin"), { recursive: true });

  // Copy Nano Banana generated thematic mood backdrops and emblem
  const moodFiles = await fs.readdir(MOODS_SRC_DIR);
  for (const file of moodFiles) {
    await fs.copyFile(
      path.join(MOODS_SRC_DIR, file),
      path.join(MOODS_OUT_DIR, file)
    );
  }

  const serializedArtworks = [];
  for (const piece of DEMO_PIECES) {
    const rawPng = await generateArtPng(piece);
    const processed = await processUploadedArtwork(rawPng, {
      maxPreviewWidth: 900,
      watermarkText: process.env.WATERMARK_TEXT || "SEIKOSHOP",
    });
    const fileName = `${piece.slug}.webp`;
    await fs.writeFile(path.join(MEDIA_DIR, fileName), processed.previewBuffer);

    serializedArtworks.push({
      id: piece.id,
      slug: piece.slug,
      title: piece.title,
      description: piece.description,
      themes: piece.themes,
      previewUrl: `./media/${fileName}`,
      external: piece.external,
    });
  }

  // Compile Tailwind stylesheet directly from project config
  execSync(
    `npx tailwindcss -i ./src/app/globals.css -o ./out-pages/styles.css --minify`,
    { stdio: "inherit" }
  );

  const payloadJson = JSON.stringify({
    themes: DEFAULT_THEMES,
    rules: SEASONAL_RULES,
    products: DEFAULT_PRODUCT_TEMPLATES,
    artworks: serializedArtworks,
    moods: MOOD_DEFINITIONS,
    moodList: MOOD_LIST,
    defaultConfig: DEFAULT_STOREFRONT_CONFIG,
  });

  await fs.writeFile(
    path.join(OUT_DIR, "shared.js"),
    buildSharedRuntimeJs(payloadJson),
    "utf8"
  );
  await fs.writeFile(
    path.join(OUT_DIR, "app.js"),
    buildStorefrontJs(),
    "utf8"
  );
  await fs.writeFile(
    path.join(OUT_DIR, "admin.js"),
    buildAdminJs(),
    "utf8"
  );

  await fs.writeFile(
    path.join(OUT_DIR, "index.html"),
    buildHtmlDocument({
      title: "SeikoShop | Curated Art Prints & Matte Stickers",
      mountId: "app",
      scriptFile: "app.js",
    }),
    "utf8"
  );

  await fs.writeFile(
    path.join(OUT_DIR, "admin.html"),
    buildHtmlDocument({
      title: "SeikoShop Admin | Mood & Storefront Controls",
      mountId: "admin-app",
      scriptFile: "admin.js",
    }),
    "utf8"
  );

  // Also support /admin/ cleanly by redirecting to ../admin.html
  await fs.writeFile(
    path.join(OUT_DIR, "admin", "index.html"),
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="robots" content="noindex, nofollow" />
  <meta http-equiv="refresh" content="0; url=../admin.html" />
  <title>Redirecting to SeikoShop Admin...</title>
  <script>window.location.replace("../admin.html");</script>
</head>
<body><a href="../admin.html">Open SeikoShop Admin</a></body>
</html>`,
    "utf8"
  );

  await fs.writeFile(
    path.join(OUT_DIR, "robots.txt"),
    "User-agent: *\nDisallow: /\n",
    "utf8"
  );
  await fs.writeFile(path.join(OUT_DIR, ".nojekyll"), "", "utf8");

  console.log(`Built static GitHub Pages showcase & admin in ${OUT_DIR}`);
}

main().catch((err) => {
  console.error("Failed to build GitHub Pages showcase:", err);
  process.exit(1);
});
