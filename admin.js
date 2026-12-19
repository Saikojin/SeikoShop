(() => {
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
    return `
      <button data-mood="${m.id}" class="group overflow-hidden rounded-2xl border text-left transition-all duration-150 ${selected ? "border-accent ring-2 ring-accent/30" : "border-subtle hover:border-strong"}">
        <div class="relative h-20 w-full overflow-hidden border-b border-subtle" style="background:${m.swatches[0]}">
          ${m.backdropFile ? `<img src="./moods/${m.backdropFile}" alt="" class="h-full w-full object-cover" />` : ""}
          <div class="absolute bottom-2 left-2.5 flex items-center gap-1.5">
            ${m.swatches.map((hex) => `<span class="h-3.5 w-3.5 rounded-full border border-black/20 shadow-sm" style="background:${hex}"></span>`).join("")}
          </div>
        </div>
        <div class="bg-surface p-3.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-display text-base font-semibold text-ink">${S.escapeHtml(m.name)}</span>
            <span class="rounded-full bg-surface-alt px-2 py-0.5 text-[11px] font-semibold text-ink-muted">${S.escapeHtml(m.shortLabel)}</span>
          </div>
          <p class="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">${S.escapeHtml(m.description)}</p>
        </div>
      </button>`;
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
    root.innerHTML = `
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

        ${state.savedBanner ? `
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-accent/10 px-5 py-3.5 text-sm font-medium text-ink">
            <span>${S.escapeHtml(state.savedBanner)}</span>
            <a href="./" class="font-semibold text-accent underline underline-offset-4">View Main Page &rarr;</a>
          </div>
        ` : ""}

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
              Active on Storefront: ${S.escapeHtml(activeMood.name)}
            </span>
          </div>

          <div class="mt-5">
            <button data-mood="auto" class="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${state.config.mood === "auto" ? "border-accent bg-accent/10" : "border-subtle bg-surface-alt/60 hover:border-strong"}">
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-display text-lg font-semibold text-ink">Auto · Match Active Season or Pinned Theme</span>
                  ${state.config.mood === "auto" ? `<span class="pill-accent rounded-full px-2.5 py-0.5 text-xs font-semibold">Selected</span>` : ""}
                </div>
                <p class="mt-1 text-sm text-ink-secondary">
                  Automatically applies the seasonal or meta-tag mood matching your active Date Travel date or Pinned Theme (currently <strong>${S.escapeHtml(resolved.primary.theme.name)}</strong>).
                </p>
              </div>
            </button>
          </div>

          <div class="mt-6">
            <p class="text-xs font-bold uppercase tracking-wider text-ink-muted">Core Gallery Moods (Light, Warm &amp; Dark)</p>
            <div class="mt-3 grid gap-4 sm:grid-cols-3">
              ${baseMoods.map(renderMoodCard).join("")}
            </div>
          </div>

          <div class="mt-7">
            <p class="text-xs font-bold uppercase tracking-wider text-ink-muted">Seasonal Thematic Configurations</p>
            <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              ${seasonalMoods.map(renderMoodCard).join("")}
            </div>
          </div>

          <div class="mt-7">
            <p class="text-xs font-bold uppercase tracking-wider text-ink-muted">Meta-Tag Theme Configurations</p>
            <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              ${thematicMoods.map(renderMoodCard).join("")}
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
                ${[
                  ["editorial", "A · Editorial Split"],
                  ["grid", "B · Grid-First"],
                  ["spotlight", "C · Spotlight Buy"],
                ].map(([id, label]) => `
                  <button data-ab="${id}" class="rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${state.config.abVariant === id ? "border-accent bg-accent text-accent-contrast" : "border-subtle bg-surface-alt text-ink-secondary hover:border-strong"}">${label}</button>
                `).join("")}
              </div>
            </div>

            <div class="mt-6">
              <p class="text-xs font-bold uppercase tracking-wider text-ink-muted">Date Travel Presets</p>
              <div class="mt-2.5 flex flex-wrap gap-2">
                ${[
                  ["", "Live Today"],
                  ["2027-01-15", "Jan (Winter)"],
                  ["2027-04-15", "Apr (Spring)"],
                  ["2027-07-15", "Jul (Summer)"],
                  ["2027-10-15", "Oct (Fall)"],
                ].map(([d, label]) => `
                  <button data-asof="${d}" class="rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${state.config.asOfDateOverride === d && !state.config.pinThemeSlug ? "border-accent bg-accent/15 text-ink" : "border-subtle bg-surface-alt text-ink-secondary hover:border-strong"}">${label}</button>
                `).join("")}
              </div>

              <div class="mt-4 grid gap-3 sm:grid-cols-2">
                <label class="block">
                  <span class="text-xs font-semibold text-ink-muted">Custom Date</span>
                  <input id="custom-date" type="date" value="${S.escapeHtml(state.config.asOfDateOverride)}" class="mt-1 w-full rounded-xl border border-subtle bg-surface-alt px-3 py-2 text-sm text-ink" />
                </label>
                <label class="block">
                  <span class="text-xs font-semibold text-ink-muted">Pin Theme Override</span>
                  <select id="override-select" class="mt-1 w-full rounded-xl border border-subtle bg-surface-alt px-3 py-2 text-sm text-ink">
                    <option value="">No Override (Seasonal Schedule)</option>
                    ${DATA.themes.map((t) => `<option value="${t.slug}" ${state.config.pinThemeSlug === t.slug ? "selected" : ""}>Pin: ${S.escapeHtml(t.name)}</option>`).join("")}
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
                <button data-filter-theme="all" class="rounded-full border px-3.5 py-1.5 text-xs font-semibold ${state.config.filterThemeSlug === "all" ? "border-accent bg-accent text-accent-contrast" : "border-subtle bg-surface-alt text-ink-secondary hover:border-strong"}">All (${DATA.artworks.length})</button>
                ${DATA.themes.map((t) => `
                  <button data-filter-theme="${t.slug}" class="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${state.config.filterThemeSlug === t.slug ? "border-accent bg-accent text-accent-contrast" : "border-subtle bg-surface-alt text-ink-secondary hover:border-strong"}">
                    <span class="h-2 w-2 rounded-full" style="background:${t.accentHex}"></span>
                    <span>${S.escapeHtml(t.name)}</span>
                  </button>
                `).join("")}
              </div>
            </div>

            <div class="mt-6 space-y-3 border-t border-subtle pt-5">
              ${[
                {
                  id: "toggle-mock-payments",
                  key: "showMockPaymentsBadge",
                  title: "Show \"Mock Payments\" Badge in Header",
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
              ].map((t) => `
                <button
                  id="${t.id}"
                  type="button"
                  role="switch"
                  aria-checked="${t.checked ? "true" : "false"}"
                  data-toggle="${t.key}"
                  class="flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border p-3.5 text-left transition-colors ${t.checked ? "border-accent bg-accent/10" : "border-subtle bg-surface-alt/60 hover:border-strong"}"
                >
                  <div>
                    <div class="text-sm font-semibold text-ink">${t.title}</div>
                    <div class="mt-0.5 text-xs text-ink-secondary">${t.desc}</div>
                  </div>
                  <span class="flex shrink-0 items-center gap-2">
                    <span class="text-xs font-semibold ${t.checked ? "text-accent" : "text-ink-muted"}">${t.checked ? "Visible" : "Hidden"}</span>
                    <span class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${t.checked ? "bg-accent" : "bg-surface-hover border border-subtle"}">
                      <span class="inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${t.checked ? "translate-x-6" : "translate-x-1"}"></span>
                    </span>
                  </span>
                </button>
              `).join("")}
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
            ${["editorial", "grid", "spotlight"].map((v) => {
              const m = state.abMetrics[v] || { impressions: 0, artClicks: 0, addToCart: 0, partnerClicks: 0, mockOrders: 0 };
              const ctr = m.impressions ? ((m.artClicks / m.impressions) * 100).toFixed(1) : "0.0";
              const atc = m.impressions ? ((m.addToCart / m.impressions) * 100).toFixed(1) : "0.0";
              return `
                <div class="rounded-xl border ${state.config.abVariant === v ? "border-accent bg-accent/10" : "border-subtle bg-surface-alt/50"} p-4">
                  <div class="flex items-center justify-between text-sm">
                    <strong class="font-display text-base uppercase text-ink">${v}</strong>
                    <span class="text-xs font-bold tabular-nums text-accent">CTR ${ctr}% · ATC ${atc}%</span>
                  </div>
                  <div class="mt-3 grid grid-cols-5 gap-1 text-center text-xs text-ink-muted">
                    <div><div class="text-base font-bold tabular-nums text-ink">${m.impressions}</div>Imp</div>
                    <div><div class="text-base font-bold tabular-nums text-ink">${m.artClicks}</div>Clicks</div>
                    <div><div class="text-base font-bold tabular-nums text-ink">${m.addToCart}</div>Bag</div>
                    <div><div class="text-base font-bold tabular-nums text-ink">${m.partnerClicks}</div>Ext</div>
                    <div><div class="text-base font-bold tabular-nums text-accent">${m.mockOrders}</div>Ord</div>
                  </div>
                </div>`;
            }).join("")}
          </div>
        </section>
      </main>
    `;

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
})();