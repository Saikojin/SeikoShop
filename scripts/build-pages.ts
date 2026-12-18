import fs from "fs/promises";
import path from "path";
import { execSync } from "child_process";
import sharp from "sharp";
import {
  DEFAULT_PRODUCT_TEMPLATES,
  DEFAULT_THEMES,
} from "../src/db/seed-data";
import { processUploadedArtwork } from "../src/lib/image-pipeline";

const OUT_DIR = path.join(process.cwd(), "out-pages");
const MEDIA_DIR = path.join(OUT_DIR, "media");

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

async function generateArtPng(piece: (typeof DEMO_PIECES)[number]): Promise<Buffer> {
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

function buildClientJs(payloadJson: string): string {
  return `(() => {
  const DATA = ${payloadJson};
  const AB_STORAGE_KEY = "seikoshop_ab_metrics_v1";
  const CART_STORAGE_KEY = "seikoshop_pages_cart_v1";

  const state = {
    variant: "editorial",
    asOf: new Date().toISOString().slice(0, 10),
    overrideThemeSlug: "",
    filterThemeSlug: "all",
    cart: [],
    drawerOpen: false,
    modalArtwork: null,
    selectedProductSlug: DATA.products[0].slug,
    checkoutOpen: false,
    checkoutRail: "stripe",
    checkoutOrder: null,
    inspectorOpen: false,
    abMetrics: {
      editorial: { impressions: 0, artClicks: 0, addToCart: 0, partnerClicks: 0, mockOrders: 0 },
      grid: { impressions: 0, artClicks: 0, addToCart: 0, partnerClicks: 0, mockOrders: 0 },
      spotlight: { impressions: 0, artClicks: 0, addToCart: 0, partnerClicks: 0, mockOrders: 0 },
    },
  };

  function loadPersisted() {
    try {
      const savedAb = JSON.parse(localStorage.getItem(AB_STORAGE_KEY) || "null");
      if (savedAb && savedAb.editorial) state.abMetrics = savedAb;
      const savedCart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "null");
      if (Array.isArray(savedCart)) state.cart = savedCart;
    } catch {}
    const params = new URLSearchParams(window.location.search);
    const abParam = params.get("ab");
    if (abParam && ["editorial", "grid", "spotlight"].includes(abParam)) {
      state.variant = abParam;
    }
    const asOfParam = params.get("asOf");
    if (asOfParam && /^\\d{4}-\\d{2}-\\d{2}$/.test(asOfParam)) {
      state.asOf = asOfParam;
    }
    const pinParam = params.get("pin");
    if (pinParam) state.overrideThemeSlug = pinParam;
  }

  function savePersisted() {
    try {
      localStorage.setItem(AB_STORAGE_KEY, JSON.stringify(state.abMetrics));
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch {}
  }

  function syncUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set("ab", state.variant);
    url.searchParams.set("asOf", state.asOf);
    if (state.overrideThemeSlug) url.searchParams.set("pin", state.overrideThemeSlug);
    else url.searchParams.delete("pin");
    window.history.replaceState({}, "", url.toString());
  }

  function trackAb(metric) {
    if (!state.abMetrics[state.variant]) return;
    state.abMetrics[state.variant][metric] += 1;
    savePersisted();
  }

  function formatMoney(cents) {
    return "$" + (cents / 100).toFixed(2);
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

  function resolveShowcase() {
    const themeBySlug = new Map(DATA.themes.map((t) => [t.slug, t]));
    const active = [];

    if (state.overrideThemeSlug && themeBySlug.has(state.overrideThemeSlug)) {
      const t = themeBySlug.get(state.overrideThemeSlug);
      active.push({
        theme: t,
        reason: "Pinned override: Studio Feature",
        score: 100000,
      });
    }

    for (const r of DATA.rules) {
      if (inWindow(state.asOf, r.startMonthDay, r.endMonthDay)) {
        const t = themeBySlug.get(r.themeSlug);
        if (t && !active.some((a) => a.theme.slug === t.slug)) {
          active.push({
            theme: t,
            reason: "Seasonal schedule: " + r.label,
            score: 10000,
          });
        }
      }
    }

    if (active.length === 0) {
      const ev = themeBySlug.get("unthemed") || DATA.themes[0];
      active.push({ theme: ev, reason: "Evergreen collection", score: 1000 });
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

    if (state.filterThemeSlug !== "all") {
      list = list.filter((a) => a.themes.includes(state.filterThemeSlug));
    }

    list.sort((a, b) => b.matchScore - a.matchScore);
    return { primary: active[0], active, artworks: list };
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
    savePersisted();
    render();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderHero(resolved) {
    const heroArt = resolved.artworks[0] || DATA.artworks[0];
    const theme = resolved.primary.theme;

    if (state.variant === "grid") {
      return \`
        <section class="border-b border-white/[0.08] pb-10 pt-4">
          <div class="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div class="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-obsidian-850 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-ivory-300">
                <span class="h-1.5 w-1.5 rounded-full" style="background:\${theme.accentHex}"></span>
                <span>Variant B (Grid-First) · \${escapeHtml(resolved.primary.reason)}</span>
              </div>
              <h1 class="mt-4 font-serif text-4xl font-medium tracking-tight text-ivory-50 sm:text-5xl">
                \${escapeHtml(theme.name)} Print Wall
              </h1>
              <p class="mt-2 max-w-2xl text-sm text-ivory-300">\${escapeHtml(theme.description)}</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button data-filter-theme="all" class="rounded-full border px-3 py-1.5 text-xs \${state.filterThemeSlug === "all" ? "border-ember-400 bg-ember-500/20 text-ivory-50" : "border-white/[0.1] bg-obsidian-900 text-ivory-300"}">All Themes</button>
              \${DATA.themes.map((t) => \`
                <button data-filter-theme="\${t.slug}" class="rounded-full border px-3 py-1.5 text-xs \${state.filterThemeSlug === t.slug ? "border-ember-400 bg-ember-500/20 text-ivory-50" : "border-white/[0.08] bg-obsidian-900 text-ivory-300 hover:border-white/[0.2]"}">
                  \${escapeHtml(t.name)}
                </button>
              \`).join("")}
            </div>
          </div>
        </section>\`;
    }

    if (state.variant === "spotlight") {
      return \`
        <section class="art-frame relative overflow-hidden rounded-2xl p-6 sm:p-10">
          <div class="grid items-center gap-8 lg:grid-cols-12">
            <div class="lg:col-span-5">
              <div class="relative aspect-square overflow-hidden rounded-xl border border-white/[0.1] bg-obsidian-950">
                <img src="\${heroArt.previewUrl}" alt="\${escapeHtml(heroArt.title)}" class="h-full w-full object-cover" />
              </div>
            </div>
            <div class="lg:col-span-7">
              <div class="inline-flex items-center gap-2 rounded-full border border-ember-500/35 bg-ember-500/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-ember-400">
                Variant C (Spotlight Quick-Buy) · \${escapeHtml(resolved.primary.reason)}
              </div>
              <h1 class="mt-5 font-serif text-4xl font-medium tracking-tight text-ivory-50 sm:text-5xl">
                \${escapeHtml(heroArt.title)}
              </h1>
              <p class="mt-3 max-w-xl text-sm leading-relaxed text-ivory-300">\${escapeHtml(heroArt.description)}</p>
              <div class="mt-6 grid gap-2.5 sm:grid-cols-2">
                \${DATA.products.map((p) => \`
                  <button data-quick-buy="\${heroArt.id}:\${p.slug}" class="flex items-center justify-between rounded-lg border border-white/[0.1] bg-obsidian-950 px-4 py-3 text-left text-xs transition-colors duration-150 hover:border-ember-400/70 hover:bg-ember-500/10">
                    <div>
                      <div class="font-medium text-ivory-50">\${escapeHtml(p.label)}</div>
                      <div class="text-ivory-400">\${escapeHtml(p.dimensionsLabel)}</div>
                    </div>
                    <span class="font-mono text-sm tabular-nums text-ember-400">\${formatMoney(p.retailPriceCents)}</span>
                  </button>
                \`).join("")}
              </div>
              <p class="mt-4 font-mono text-[11px] text-ivory-400">One-click format adds straight to Collector Bag · Watermarked web preview</p>
            </div>
          </div>
        </section>\`;
    }

    // Variant A: Editorial Split (default)
    return \`
      <section class="grid items-center gap-10 border-b border-white/[0.08] pb-16 pt-4 lg:grid-cols-12">
        <div class="lg:col-span-6">
          <div class="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-obsidian-850 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-ivory-300">
            <span class="h-1.5 w-1.5 rounded-full" style="background:\${theme.accentHex}"></span>
            <span>\${escapeHtml(resolved.primary.reason)}</span>
          </div>
          <h1 class="mt-6 font-serif text-5xl font-medium leading-[1.04] tracking-tight text-ivory-50 sm:text-6xl">
            \${escapeHtml(theme.name)}
          </h1>
          <p class="mt-5 max-w-xl text-base leading-relaxed text-ivory-300">\${escapeHtml(theme.description)}</p>
          <div class="mt-8 flex flex-wrap items-center gap-3">
            <button data-open-art="\${heroArt.id}" class="inline-flex items-center gap-2 rounded-md bg-ivory-50 px-5 py-3 text-sm font-medium text-obsidian-950 transition-transform duration-150 ease-out hover:bg-ivory-200">
              Inspect Featured Piece
            </button>
            <button data-filter-theme="\${theme.slug}" class="inline-flex items-center gap-2 rounded-md border border-white/[0.12] bg-obsidian-850 px-5 py-3 text-sm text-ivory-100 hover:border-white/[0.24]">
              Filter \${escapeHtml(theme.name)}
            </button>
          </div>
          <div class="mt-10 flex flex-wrap gap-2">
            <button data-filter-theme="all" class="rounded-full border px-3 py-1.5 text-xs \${state.filterThemeSlug === "all" ? "border-ember-400/60 bg-ember-500/15 text-ivory-50" : "border-white/[0.08] bg-obsidian-900 text-ivory-300"}">All (\${DATA.artworks.length})</button>
            \${DATA.themes.map((t) => \`
              <button data-filter-theme="\${t.slug}" class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs \${state.filterThemeSlug === t.slug ? "border-ember-400/60 bg-ember-500/15 text-ivory-50" : "border-white/[0.08] bg-obsidian-900 text-ivory-300 hover:border-white/[0.2]"}">
                <span class="h-1.5 w-1.5 rounded-full" style="background:\${t.accentHex}"></span>
                <span>\${escapeHtml(t.name)}</span>
              </button>
            \`).join("")}
          </div>
        </div>
        <div class="lg:col-span-6">
          <button data-open-art="\${heroArt.id}" class="art-frame group block w-full overflow-hidden rounded-xl p-4 text-left transition-transform duration-200 ease-out hover:-translate-y-0.5">
            <div class="relative aspect-square overflow-hidden rounded-lg bg-obsidian-950">
              <img src="\${heroArt.previewUrl}" alt="\${escapeHtml(heroArt.title)}" class="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]" />
              <div class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-obsidian-950/90 via-obsidian-950/35 to-transparent p-5">
                <div class="flex items-end justify-between gap-4">
                  <div>
                    <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-ember-400">Featured Plate · \${escapeHtml(heroArt.matchedThemeSlug)}</p>
                    <h2 class="mt-1 font-serif text-2xl text-ivory-50">\${escapeHtml(heroArt.title)}</h2>
                  </div>
                  <span class="font-mono text-sm tabular-nums text-ivory-100">From $6.00</span>
                </div>
              </div>
            </div>
          </button>
        </div>
      </section>\`;
  }

  function render() {
    const resolved = resolveShowcase();
    const cartCount = state.cart.reduce((s, i) => s + i.quantity, 0);
    const subtotal = state.cart.reduce((s, i) => s + i.unitPriceCents * i.quantity, 0);
    const gridCols = state.variant === "grid" ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3";

    const root = document.getElementById("app");
    root.innerHTML = \`
      <!-- Build Inspection & A/B Testing Control Strip -->
      <div class="border-b border-ember-500/30 bg-obsidian-900/95 px-4 py-2.5 text-xs">
        <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono text-[10px] uppercase tracking-[0.16em] text-ember-400">A/B Test Variant:</span>
            \${[
              ["editorial", "A · Editorial Split"],
              ["grid", "B · Grid-First"],
              ["spotlight", "C · Spotlight Buy"],
            ].map(([id, label]) => \`
              <button data-ab="\${id}" class="rounded px-2.5 py-1 font-mono text-[11px] \${state.variant === id ? "bg-ember-500 font-medium text-obsidian-950" : "border border-white/[0.12] bg-obsidian-950 text-ivory-300 hover:border-white/[0.25]"}">\${label}</button>
            \`).join("")}
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono text-[10px] uppercase tracking-[0.14em] text-ivory-400">Date Travel:</span>
            \${[
              ["2027-01-15", "Jan (Winter)"],
              ["2027-04-15", "Apr (Spring)"],
              ["2027-07-15", "Jul (Summer)"],
              ["2027-10-15", "Oct (Fall)"],
            ].map(([d, label]) => \`
              <button data-asof="\${d}" class="rounded px-2 py-1 font-mono text-[10px] \${state.asOf === d && !state.overrideThemeSlug ? "border border-ember-400/60 bg-ember-500/15 text-ivory-50" : "border border-white/[0.1] bg-obsidian-950 text-ivory-300"}">\${label}</button>
            \`).join("")}
            <select id="override-select" class="rounded border border-white/[0.12] bg-obsidian-950 px-2 py-1 font-mono text-[10px] text-ivory-200">
              <option value="">No Override</option>
              \${DATA.themes.map((t) => \`<option value="\${t.slug}" \${state.overrideThemeSlug === t.slug ? "selected" : ""}>Pin: \${escapeHtml(t.name)}</option>\`).join("")}
            </select>
            <button id="toggle-inspector" class="rounded border border-ember-400/40 bg-ember-500/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ember-400">
              \${state.inspectorOpen ? "Hide A/B Metrics" : "A/B Metrics"}
            </button>
          </div>
        </div>

        \${state.inspectorOpen ? \`
          <div class="mx-auto mt-3 max-w-7xl rounded-lg border border-white/[0.1] bg-obsidian-950 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2 pb-3">
              <p class="font-mono text-[11px] text-ivory-300">Live browser A/B telemetry (persisted locally · share URLs with <code class="text-ember-400">?ab=editorial</code>, <code class="text-ember-400">?ab=grid</code>, or <code class="text-ember-400">?ab=spotlight</code>)</p>
              <button id="reset-ab" class="rounded border border-white/[0.15] px-2.5 py-1 font-mono text-[10px] text-ivory-300 hover:text-ivory-50">Reset Counters</button>
            </div>
            <div class="grid gap-3 sm:grid-cols-3">
              \${["editorial", "grid", "spotlight"].map((v) => {
                const m = state.abMetrics[v];
                const ctr = m.impressions ? ((m.artClicks / m.impressions) * 100).toFixed(1) : "0.0";
                const atc = m.impressions ? ((m.addToCart / m.impressions) * 100).toFixed(1) : "0.0";
                return \`
                  <div class="rounded border \${state.variant === v ? "border-ember-400/60 bg-obsidian-850" : "border-white/[0.08] bg-obsidian-900"} p-3 font-mono text-[11px]">
                    <div class="flex justify-between text-ivory-100"><strong class="uppercase">\${v}</strong><span class="text-ember-400">CTR \${ctr}% · ATC \${atc}%</span></div>
                    <div class="mt-2 grid grid-cols-5 gap-1 text-center text-[10px] text-ivory-400">
                      <div><div class="text-ivory-100">\${m.impressions}</div>Imp</div>
                      <div><div class="text-ivory-100">\${m.artClicks}</div>Clicks</div>
                      <div><div class="text-ivory-100">\${m.addToCart}</div>Bag</div>
                      <div><div class="text-ivory-100">\${m.partnerClicks}</div>Ext</div>
                      <div><div class="text-ember-400">\${m.mockOrders}</div>Ord</div>
                    </div>
                  </div>\`;
              }).join("")}
            </div>
          </div>
        \` : ""}
      </div>

      <!-- Sticky Header -->
      <header class="sticky top-0 z-40 border-b border-white/[0.08] bg-obsidian-950/85 backdrop-blur-md">
        <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div class="flex items-baseline gap-2.5">
            <span class="font-serif text-2xl font-medium tracking-tight text-ivory-50">SeikoShop</span>
            <span class="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-ivory-400 sm:inline">GitHub Pages Preview</span>
          </div>
          <div class="flex items-center gap-3">
            <span class="hidden rounded-full border border-ember-500/30 bg-ember-500/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ember-400 sm:inline-block">Mock Payments</span>
            <button id="open-bag" class="flex items-center gap-2 rounded-md border border-white/[0.12] bg-obsidian-800 px-3.5 py-2 text-xs text-ivory-50 hover:border-ember-400/50">
              <span>Bag</span>
              <span class="font-mono tabular-nums text-ember-400">\${cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      <!-- Main Exhibition -->
      <main class="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
        \${renderHero(resolved)}

        <section class="pt-14">
          <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p class="font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-400">
                Rotation as of \${escapeHtml(state.asOf)} · \${resolved.artworks.length} piece(s)
              </p>
              <h2 class="mt-2 font-serif text-3xl tracking-tight text-ivory-50">Now Hanging in the Gallery</h2>
            </div>
            <p class="max-w-md text-xs text-ivory-400">
              Previews are resized and watermarked via Sharp. Click any artwork to inspect Printful formats, partner marketplace links, or test mock Stripe and PayPal checkout.
            </p>
          </div>

          <div class="mt-9 grid gap-7 \${gridCols}">
            \${resolved.artworks.map((art) => \`
              <button data-open-art="\${art.id}" class="art-frame group flex flex-col overflow-hidden rounded-xl p-3.5 text-left transition-transform duration-200 ease-out hover:-translate-y-0.5">
                <div class="relative aspect-square w-full overflow-hidden rounded-lg bg-obsidian-950">
                  <img src="\${art.previewUrl}" alt="\${escapeHtml(art.title)}" class="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]" />
                  <div class="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    \${art.themes.map((slug) => \`
                      <span class="rounded-full border border-white/[0.12] bg-obsidian-950/80 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ivory-100 backdrop-blur-sm">\${escapeHtml(slug)}</span>
                    \`).join("")}
                  </div>
                </div>
                <div class="flex w-full flex-1 flex-col justify-between px-1 pb-1 pt-4">
                  <div>
                    <h3 class="font-serif text-xl tracking-tight text-ivory-50 group-hover:text-ember-400">\${escapeHtml(art.title)}</h3>
                    <p class="mt-1 line-clamp-2 text-xs leading-relaxed text-ivory-400">\${escapeHtml(art.description)}</p>
                  </div>
                  <div class="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                    <span class="font-mono text-[10px] uppercase tracking-[0.12em] text-ivory-400">4 formats\${art.external.length ? " · +" + art.external.length + " partner" : ""}</span>
                    <span class="font-mono text-sm tabular-nums text-ember-400">From $6.00</span>
                  </div>
                </div>
              </button>
            \`).join("")}
          </div>
        </section>
      </main>

      <!-- Artwork Detail Modal -->
      \${state.modalArtwork ? \`
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div class="art-frame max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-xl p-6 sm:p-8">
            <div class="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <p class="font-mono text-[10px] uppercase tracking-[0.16em] text-ember-400">\${escapeHtml(state.modalArtwork.themes.join(" · "))}</p>
                <h2 class="mt-1 font-serif text-3xl text-ivory-50">\${escapeHtml(state.modalArtwork.title)}</h2>
              </div>
              <button id="close-art-modal" class="rounded border border-white/[0.12] px-3 py-1.5 text-xs text-ivory-300 hover:text-ivory-50">Close</button>
            </div>
            <div class="mt-6 grid gap-8 md:grid-cols-12">
              <div class="md:col-span-6">
                <img src="\${state.modalArtwork.previewUrl}" alt="\${escapeHtml(state.modalArtwork.title)}" class="w-full rounded-lg border border-white/[0.08]" />
                <p class="mt-2.5 text-[11px] text-ivory-400">Watermarked preview · Master ships clean at 300 DPI.</p>
              </div>
              <div class="md:col-span-6">
                <p class="text-sm leading-relaxed text-ivory-300">\${escapeHtml(state.modalArtwork.description)}</p>
                <h3 class="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-ivory-400">Direct Studio Editions (Printful US)</h3>
                <div class="mt-3 space-y-2">
                  \${DATA.products.map((p) => \`
                    <button data-select-product="\${p.slug}" class="flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-xs \${state.selectedProductSlug === p.slug ? "border-ember-400/70 bg-ember-500/15 text-ivory-50" : "border-white/[0.08] bg-obsidian-950 text-ivory-300"}">
                      <div>
                        <div class="font-medium">\${escapeHtml(p.label)}</div>
                        <div class="text-ivory-400">\${escapeHtml(p.dimensionsLabel)}</div>
                      </div>
                      <span class="font-mono tabular-nums text-ember-400">\${formatMoney(p.retailPriceCents)}</span>
                    </button>
                  \`).join("")}
                </div>
                <button id="modal-add-bag" class="mt-5 w-full rounded-md bg-ember-500 px-4 py-3 text-sm font-medium text-obsidian-950 hover:bg-ember-400">
                  Add Selected Format to Bag
                </button>
                \${state.modalArtwork.external.length ? \`
                  <div class="mt-6 border-t border-white/[0.08] pt-4">
                    <p class="font-mono text-[10px] uppercase tracking-[0.16em] text-ivory-400">Partner Marketplaces</p>
                    <div class="mt-2 space-y-2">
                      \${state.modalArtwork.external.map((ex) => \`
                        <a href="\${ex.url}" target="_blank" rel="noopener noreferrer" data-partner-click="1" class="flex items-center justify-between rounded border border-white/[0.1] bg-obsidian-950 px-3.5 py-2.5 text-xs text-ivory-200 hover:border-white/[0.22]">
                          <span>\${escapeHtml(ex.label)}</span>
                          <span class="font-mono text-[10px] uppercase text-ivory-400">\${escapeHtml(ex.marketplace)}</span>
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
        <div class="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
          <aside class="flex h-[100dvh] w-full max-w-md flex-col border-l border-white/[0.1] bg-obsidian-900">
            <div class="flex items-center justify-between border-b border-white/[0.08] px-6 py-5">
              <h2 class="font-serif text-xl text-ivory-50">Collector Bag (\${cartCount})</h2>
              <button id="close-bag" class="text-xs text-ivory-300 hover:text-ivory-50">Close</button>
            </div>
            <div class="flex-1 overflow-y-auto px-6 py-5">
              \${state.cart.length === 0 ? \`
                <p class="text-sm text-ivory-400">Your bag is empty.</p>
              \` : state.cart.map((item, idx) => \`
                <div class="mb-3 flex gap-3 rounded-lg border border-white/[0.08] bg-obsidian-950 p-3">
                  <img src="\${item.previewUrl}" alt="\${escapeHtml(item.title)}" class="h-16 w-16 rounded object-cover" />
                  <div class="flex-1">
                    <div class="font-serif text-base text-ivory-50">\${escapeHtml(item.title)}</div>
                    <div class="text-xs text-ivory-400">\${escapeHtml(item.productLabel)} x \${item.quantity}</div>
                    <div class="mt-1 flex items-center justify-between">
                      <span class="font-mono text-xs text-ember-400">\${formatMoney(item.unitPriceCents * item.quantity)}</span>
                      <button data-remove-cart="\${idx}" class="text-[11px] text-red-400">Remove</button>
                    </div>
                  </div>
                </div>
              \`).join("")}
            </div>
            \${state.cart.length > 0 ? \`
              <div class="border-t border-white/[0.08] bg-obsidian-950 p-6">
                <div class="flex justify-between text-sm"><span>Subtotal</span><span class="font-mono text-ember-400">\${formatMoney(subtotal)}</span></div>
                <p class="mt-1 text-[11px] text-ivory-400">Mock checkout simulator · Zero real charges</p>
                <div class="mt-4 grid gap-2">
                  <button data-start-checkout="stripe" class="w-full rounded-md bg-ivory-50 py-2.5 text-xs font-medium text-obsidian-950">Checkout with Stripe (Mock)</button>
                  <button data-start-checkout="paypal" class="w-full rounded-md border border-ember-400/50 bg-ember-500/15 py-2.5 text-xs font-medium text-ember-400">Checkout with PayPal (Mock)</button>
                </div>
              </div>
            \` : ""}
          </aside>
        </div>
      \` : ""}

      <!-- Mock Checkout Modal -->
      \${state.checkoutOpen ? \`
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div class="art-frame w-full max-w-lg rounded-xl p-6 sm:p-8">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="font-mono text-[10px] uppercase tracking-[0.16em] text-ember-400">Simulated \${state.checkoutRail.toUpperCase()} Gateway</p>
                <h2 class="mt-1 font-serif text-2xl text-ivory-50">\${state.checkoutOrder ? "Mock Order Confirmed" : "Approve Test Payment"}</h2>
              </div>
              <button id="close-checkout" class="text-xs text-ivory-300">Close</button>
            </div>
            \${state.checkoutOrder ? \`
              <div class="mt-5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-ivory-100">
                <p class="font-mono text-emerald-300">Order \${state.checkoutOrder.orderNumber} · POD \${state.checkoutOrder.podId}</p>
                <p class="mt-2 text-ivory-300">Simulated \${state.checkoutOrder.rail.toUpperCase()} payment succeeded and logged in A/B metrics for variant <strong>\${state.variant}</strong>.</p>
              </div>
            \` : \`
              <p class="mt-3 text-xs text-ivory-300">Static GitHub Pages demo mode. No card or PayPal account is charged.</p>
              <div class="mt-4 rounded-lg border border-white/[0.08] bg-obsidian-950 p-4 font-mono text-xs">
                <div class="flex justify-between"><span>Subtotal</span><span>\${formatMoney(subtotal)}</span></div>
                <div class="mt-1 flex justify-between text-ivory-400"><span>US Printful Standard (Mock)</span><span>$4.99</span></div>
                <div class="mt-2 flex justify-between border-t border-white/[0.08] pt-2 text-ember-400"><span>Total</span><span>\${formatMoney(subtotal + 499)}</span></div>
              </div>
              <button id="approve-mock-order" class="mt-5 w-full rounded-md bg-ember-500 py-3 text-sm font-medium text-obsidian-950">Approve Mock \${state.checkoutRail.toUpperCase()} Order</button>
            \`}
          </div>
        </div>
      \` : ""}
    \`;

    bindEvents();
  }

  function bindEvents() {
    document.querySelectorAll("[data-ab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.variant = btn.getAttribute("data-ab");
        trackAb("impressions");
        syncUrl();
        render();
      });
    });

    document.querySelectorAll("[data-asof]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.asOf = btn.getAttribute("data-asof");
        state.overrideThemeSlug = "";
        syncUrl();
        render();
      });
    });

    const overrideEl = document.getElementById("override-select");
    if (overrideEl) {
      overrideEl.addEventListener("change", (e) => {
        state.overrideThemeSlug = e.target.value;
        syncUrl();
        render();
      });
    }

    const inspBtn = document.getElementById("toggle-inspector");
    if (inspBtn) {
      inspBtn.addEventListener("click", () => {
        state.inspectorOpen = !state.inspectorOpen;
        render();
      });
    }

    const resetBtn = document.getElementById("reset-ab");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state.abMetrics = {
          editorial: { impressions: 0, artClicks: 0, addToCart: 0, partnerClicks: 0, mockOrders: 0 },
          grid: { impressions: 0, artClicks: 0, addToCart: 0, partnerClicks: 0, mockOrders: 0 },
          spotlight: { impressions: 0, artClicks: 0, addToCart: 0, partnerClicks: 0, mockOrders: 0 },
        };
        savePersisted();
        render();
      });
    }

    document.querySelectorAll("[data-filter-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filterThemeSlug = btn.getAttribute("data-filter-theme");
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
    if (closeModal) {
      closeModal.addEventListener("click", () => {
        state.modalArtwork = null;
        render();
      });
    }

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
        savePersisted();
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
    if (closeCheckout) {
      closeCheckout.addEventListener("click", () => {
        state.checkoutOpen = false;
        render();
      });
    }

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
        savePersisted();
        render();
      });
    }
  }

  loadPersisted();
  trackAb("impressions");
  syncUrl();
  render();
})();`;
}

async function main() {
  await fs.rm(OUT_DIR, { recursive: true, force: true });
  await fs.mkdir(MEDIA_DIR, { recursive: true });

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

  // Compile Tailwind stylesheet directly from our project config
  execSync(
    `npx tailwindcss -i ./src/app/globals.css -o ./out-pages/styles.css --minify`,
    { stdio: "inherit" }
  );

  const payloadJson = JSON.stringify({
    themes: DEFAULT_THEMES,
    rules: SEASONAL_RULES,
    products: DEFAULT_PRODUCT_TEMPLATES,
    artworks: serializedArtworks,
  });

  await fs.writeFile(
    path.join(OUT_DIR, "app.js"),
    buildClientJs(payloadJson),
    "utf8"
  );

  const html = `<!doctype html>
<html lang="en" class="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>SeikoShop | Dark Moody Print &amp; Sticker Showcase</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <style>
    :root {
      --font-serif: 'Cormorant Garamond', Georgia, serif;
      --font-sans: 'Inter', system-ui, sans-serif;
      --font-mono: 'JetBrains Mono', ui-monospace, monospace;
    }
  </style>
  <link rel="stylesheet" href="./styles.css" />
</head>
<body class="gallery-backdrop min-h-screen bg-obsidian-950 font-sans text-ivory-50 antialiased">
  <div id="app"></div>
  <script src="./app.js" defer></script>
</body>
</html>`;

  await fs.writeFile(path.join(OUT_DIR, "index.html"), html, "utf8");
  await fs.writeFile(
    path.join(OUT_DIR, "robots.txt"),
    "User-agent: *\nDisallow: /\n",
    "utf8"
  );
  await fs.writeFile(path.join(OUT_DIR, ".nojekyll"), "", "utf8");

  console.log(`Built static GitHub Pages showcase in ${OUT_DIR}`);
}

main().catch((err) => {
  console.error("Failed to build GitHub Pages showcase:", err);
  process.exit(1);
});
