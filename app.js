(() => {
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
  if (urlAsOf && /^\d{4}-\d{2}-\d{2}$/.test(urlAsOf)) {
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
    return `
      <div class="mt-8 flex flex-wrap gap-2">
        <button data-filter-theme="all" class="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${state.config.filterThemeSlug === "all" ? "border-accent bg-accent text-accent-contrast" : "border-subtle bg-surface text-ink-secondary hover:border-strong"}">All (${DATA.artworks.length})</button>
        ${DATA.themes.map((t) => `
          <button data-filter-theme="${t.slug}" class="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${state.config.filterThemeSlug === t.slug ? "border-accent bg-accent text-accent-contrast" : "border-subtle bg-surface text-ink-secondary hover:border-strong"}">
            <span class="h-2 w-2 rounded-full" style="background:${t.accentHex}"></span>
            <span>${S.escapeHtml(t.name)}</span>
          </button>
        `).join("")}
      </div>`;
  }

  function renderHero(resolved) {
    const heroArt = resolved.artworks[0] || DATA.artworks[0];
    const theme = resolved.primary.theme;
    const variant = state.config.abVariant || "editorial";

    if (variant === "grid") {
      return `
        <section class="hero-atmosphere p-7 sm:p-10">
          <div class="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div class="pill-soft inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold">
                <span class="h-2 w-2 rounded-full" style="background:${theme.accentHex}"></span>
                <span>${S.escapeHtml(resolved.primary.reason)}</span>
              </div>
              <h1 class="mt-4 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
                ${S.escapeHtml(theme.name)} Print Wall
              </h1>
              <p class="mt-3 max-w-2xl text-base leading-relaxed text-ink-secondary">${S.escapeHtml(theme.description)}</p>
              ${renderThemePillsIfEnabled()}
            </div>
            <button data-open-art="${heroArt.id}" class="btn-primary inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold">
              Inspect Featured Piece
            </button>
          </div>
        </section>`;
    }

    if (variant === "spotlight") {
      return `
        <section class="hero-atmosphere p-7 sm:p-10">
          <div class="grid items-center gap-8 lg:grid-cols-12">
            <div class="lg:col-span-5">
              <div class="art-frame overflow-hidden rounded-2xl p-3">
                <div class="relative aspect-square overflow-hidden rounded-xl bg-surface-alt">
                  <img src="${heroArt.previewUrl}" alt="${S.escapeHtml(heroArt.title)}" class="h-full w-full object-cover" />
                </div>
              </div>
            </div>
            <div class="lg:col-span-7">
              <div class="pill-accent inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold">
                <span>${S.escapeHtml(resolved.primary.reason)}</span>
              </div>
              <h1 class="mt-5 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
                ${S.escapeHtml(heroArt.title)}
              </h1>
              <p class="mt-3 max-w-xl text-base leading-relaxed text-ink-secondary">${S.escapeHtml(heroArt.description)}</p>
              <div class="mt-6 grid gap-3 sm:grid-cols-2">
                ${DATA.products.map((p) => `
                  <button data-quick-buy="${heroArt.id}:${p.slug}" class="flex items-center justify-between rounded-xl border border-subtle bg-surface/95 px-4 py-3.5 text-left transition-colors duration-150 hover:border-accent hover:bg-surface">
                    <div>
                      <div class="text-sm font-semibold text-ink">${S.escapeHtml(p.label)}</div>
                      <div class="text-xs text-ink-muted">${S.escapeHtml(p.dimensionsLabel)}</div>
                    </div>
                    <span class="text-sm font-bold tabular-nums text-accent">${S.formatMoney(p.retailPriceCents)}</span>
                  </button>
                `).join("")}
              </div>
              <p class="mt-4 text-xs font-medium text-ink-muted">Select any format to add directly to your Collector Bag · Watermarked web preview</p>
            </div>
          </div>
        </section>`;
    }

    // Variant A: Editorial Split (default)
    return `
      <section class="hero-atmosphere p-7 sm:p-11">
        <div class="grid items-center gap-10 lg:grid-cols-12">
          <div class="lg:col-span-6">
            <div class="pill-soft inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold">
              <span class="h-2 w-2 rounded-full" style="background:${theme.accentHex}"></span>
              <span>${S.escapeHtml(resolved.primary.reason)}</span>
            </div>
            <h1 class="mt-5 font-display text-5xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-6xl">
              ${S.escapeHtml(theme.name)}
            </h1>
            <p class="mt-5 max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">${S.escapeHtml(theme.description)}</p>
            <div class="mt-8 flex flex-wrap items-center gap-3">
              <button data-open-art="${heroArt.id}" class="btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold active:scale-[0.99]">
                Inspect Featured Piece
              </button>
              <a href="#gallery" class="btn-secondary inline-flex items-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold">
                Explore Gallery
              </a>
            </div>
            ${renderThemePillsIfEnabled()}
          </div>
          <div class="lg:col-span-6">
            <button data-open-art="${heroArt.id}" class="art-frame group block w-full overflow-hidden rounded-2xl p-4 text-left transition-transform duration-200 ease-out hover:-translate-y-0.5">
              <div class="relative aspect-square overflow-hidden rounded-xl bg-surface-alt">
                <img src="${heroArt.previewUrl}" alt="${S.escapeHtml(heroArt.title)}" class="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]" />
                <div class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-5">
                  <div class="flex items-end justify-between gap-4">
                    <div>
                      <p class="text-xs font-semibold tracking-wide text-amber-200">Featured Plate</p>
                      <h2 class="mt-0.5 font-display text-2xl font-semibold text-white">${S.escapeHtml(heroArt.title)}</h2>
                    </div>
                    <span class="rounded-full bg-black/50 px-3 py-1 text-sm font-semibold tabular-nums text-white backdrop-blur-sm">From $6.00</span>
                  </div>
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>`;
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
    root.innerHTML = `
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
            ${state.config.showMockPaymentsBadge ? `
              <span class="pill-accent hidden rounded-full px-3 py-1 text-xs font-semibold sm:inline-block">Mock Payments</span>
            ` : ""}
            <a href="./admin.html" class="btn-secondary rounded-xl px-3.5 py-2 text-sm font-medium">
              Admin
            </a>
            <button id="open-bag" class="btn-secondary flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold">
              <span>Bag</span>
              <span class="tabular-nums text-accent">${cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      <!-- Main Exhibition -->
      <main class="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
        ${renderHero(resolved)}

        <section id="gallery" class="pt-14">
          <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Rotation as of ${S.escapeHtml(resolved.asOf)} · ${resolved.artworks.length} piece(s)
              </p>
              <h2 class="mt-1.5 font-display text-3xl font-semibold tracking-tight text-ink">Now Hanging in the Gallery</h2>
            </div>
            <p class="max-w-md text-sm leading-relaxed text-ink-secondary">
              Previews are resized and watermarked via Sharp. Click any artwork to inspect Printful formats, partner marketplace links, or test checkout.
            </p>
          </div>

          <div class="mt-9 grid gap-7 ${gridCols}">
            ${resolved.artworks.map((art) => `
              <button data-open-art="${art.id}" class="art-frame group flex flex-col overflow-hidden rounded-2xl p-3.5 text-left transition-transform duration-200 ease-out hover:-translate-y-0.5">
                <div class="relative aspect-square w-full overflow-hidden rounded-xl bg-surface-alt">
                  <img src="${art.previewUrl}" alt="${S.escapeHtml(art.title)}" class="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]" />
                  ${state.config.showCardThemeTags ? `
                    <div class="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      ${art.themes.map((slug) => `
                        <span class="rounded-full border border-subtle px-2.5 py-0.5 text-xs font-semibold backdrop-blur-sm" style="background:var(--badge-bg);color:var(--badge-text)">${S.escapeHtml(slug)}</span>
                      `).join("")}
                    </div>
                  ` : ""}
                </div>
                <div class="flex w-full flex-1 flex-col justify-between px-1.5 pb-1 pt-4">
                  <div>
                    <h3 class="font-display text-xl font-semibold tracking-tight text-ink transition-colors group-hover:text-accent">${S.escapeHtml(art.title)}</h3>
                    <p class="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-secondary">${S.escapeHtml(art.description)}</p>
                  </div>
                  <div class="mt-4 flex items-center justify-between border-t border-subtle pt-3">
                    <span class="text-xs font-medium text-ink-muted">4 formats${art.external.length ? " · +" + art.external.length + " partner" : ""}</span>
                    <span class="text-sm font-bold tabular-nums text-accent">From $6.00</span>
                  </div>
                </div>
              </button>
            `).join("")}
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
            <span>Mood: ${S.escapeHtml(activeMood.name)}</span>
            <a href="./admin.html" class="rounded-full border border-subtle bg-surface-alt px-3 py-1 text-ink-secondary hover:border-strong hover:text-ink">Admin Controls</a>
          </div>
        </div>
      </footer>

      <!-- Artwork Detail Modal -->
      ${state.modalArtwork ? `
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div class="art-frame max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl p-6 sm:p-8">
            <div class="flex items-start justify-between gap-4 border-b border-subtle pb-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider text-accent">${S.escapeHtml(state.modalArtwork.themes.join(" · "))}</p>
                <h2 class="mt-1 font-display text-3xl font-semibold text-ink">${S.escapeHtml(state.modalArtwork.title)}</h2>
              </div>
              <button id="close-art-modal" class="btn-secondary rounded-xl px-3.5 py-1.5 text-sm font-semibold">Close</button>
            </div>
            <div class="mt-6 grid gap-8 md:grid-cols-12">
              <div class="md:col-span-6">
                <img src="${state.modalArtwork.previewUrl}" alt="${S.escapeHtml(state.modalArtwork.title)}" class="w-full rounded-xl border border-subtle" />
                <p class="mt-3 text-xs font-medium text-ink-muted">Watermarked web preview · Master ships clean at 300 DPI.</p>
              </div>
              <div class="md:col-span-6">
                <p class="text-base leading-relaxed text-ink-secondary">${S.escapeHtml(state.modalArtwork.description)}</p>
                <h3 class="mt-6 text-xs font-bold uppercase tracking-wider text-ink-muted">Direct Studio Editions (Printful US)</h3>
                <div class="mt-3 space-y-2.5">
                  ${DATA.products.map((p) => `
                    <button data-select-product="${p.slug}" class="flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${state.selectedProductSlug === p.slug ? "border-accent bg-accent/10 text-ink" : "border-subtle bg-surface-alt/60 text-ink-secondary hover:border-strong"}">
                      <div>
                        <div class="text-sm font-semibold text-ink">${S.escapeHtml(p.label)}</div>
                        <div class="text-xs text-ink-muted">${S.escapeHtml(p.dimensionsLabel)}</div>
                      </div>
                      <span class="text-sm font-bold tabular-nums text-accent">${S.formatMoney(p.retailPriceCents)}</span>
                    </button>
                  `).join("")}
                </div>
                <button id="modal-add-bag" class="btn-accent mt-5 w-full rounded-xl px-4 py-3.5 text-sm font-semibold">
                  Add Selected Format to Bag
                </button>
                ${state.modalArtwork.external.length ? `
                  <div class="mt-6 border-t border-subtle pt-4">
                    <p class="text-xs font-bold uppercase tracking-wider text-ink-muted">Partner Marketplaces</p>
                    <div class="mt-2.5 space-y-2">
                      ${state.modalArtwork.external.map((ex) => `
                        <a href="${ex.url}" target="_blank" rel="noopener noreferrer" data-partner-click="1" class="btn-secondary flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium">
                          <span>${S.escapeHtml(ex.label)}</span>
                          <span class="text-xs font-semibold uppercase text-ink-muted">${S.escapeHtml(ex.marketplace)}</span>
                        </a>
                      `).join("")}
                    </div>
                  </div>
                ` : ""}
              </div>
            </div>
          </div>
        </div>
      ` : ""}

      <!-- Collector Bag Drawer -->
      ${state.drawerOpen ? `
        <div class="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <aside class="flex h-[100dvh] w-full max-w-md flex-col border-l border-subtle bg-surface">
            <div class="flex items-center justify-between border-b border-subtle px-6 py-5">
              <h2 class="font-display text-xl font-semibold text-ink">Collector Bag (${cartCount})</h2>
              <button id="close-bag" class="btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold">Close</button>
            </div>
            <div class="flex-1 overflow-y-auto px-6 py-5">
              ${state.cart.length === 0 ? `
                <p class="text-sm text-ink-secondary">Your bag is empty.</p>
              ` : state.cart.map((item, idx) => `
                <div class="mb-3 flex gap-3.5 rounded-xl border border-subtle bg-surface-alt/60 p-3.5">
                  <img src="${item.previewUrl}" alt="${S.escapeHtml(item.title)}" class="h-16 w-16 rounded-lg object-cover" />
                  <div class="flex-1">
                    <div class="font-display text-base font-semibold text-ink">${S.escapeHtml(item.title)}</div>
                    <div class="text-xs text-ink-secondary">${S.escapeHtml(item.productLabel)} x ${item.quantity}</div>
                    <div class="mt-1.5 flex items-center justify-between">
                      <span class="text-sm font-bold tabular-nums text-accent">${S.formatMoney(item.unitPriceCents * item.quantity)}</span>
                      <button data-remove-cart="${idx}" class="text-xs font-semibold text-red-500 hover:underline">Remove</button>
                    </div>
                  </div>
                </div>
              `).join("")}
            </div>
            ${state.cart.length > 0 ? `
              <div class="border-t border-subtle bg-surface-alt/50 p-6">
                <div class="flex justify-between text-base font-semibold text-ink"><span>Subtotal</span><span class="tabular-nums text-accent">${S.formatMoney(subtotal)}</span></div>
                <p class="mt-1 text-xs text-ink-muted">Simulated checkout · Zero real charges</p>
                <div class="mt-4 grid gap-2.5">
                  <button data-start-checkout="stripe" class="btn-primary w-full rounded-xl py-3 text-sm font-semibold">Checkout with Stripe</button>
                  <button data-start-checkout="paypal" class="btn-secondary w-full rounded-xl py-3 text-sm font-semibold">Checkout with PayPal</button>
                </div>
              </div>
            ` : ""}
          </aside>
        </div>
      ` : ""}

      <!-- Mock Checkout Modal -->
      ${state.checkoutOpen ? `
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div class="art-frame w-full max-w-lg rounded-2xl p-6 sm:p-8">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-bold uppercase tracking-wider text-accent">Simulated ${state.checkoutRail.toUpperCase()} Gateway</p>
                <h2 class="mt-1 font-display text-2xl font-semibold text-ink">${state.checkoutOrder ? "Test Order Confirmed" : "Approve Test Payment"}</h2>
              </div>
              <button id="close-checkout" class="btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold">Close</button>
            </div>
            ${state.checkoutOrder ? `
              <div class="mt-5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-sm text-ink">
                <p class="font-semibold text-emerald-700 dark:text-emerald-300">Order ${state.checkoutOrder.orderNumber} · POD ${state.checkoutOrder.podId}</p>
                <p class="mt-2 text-ink-secondary">Simulated ${state.checkoutOrder.rail.toUpperCase()} payment succeeded and logged in Admin A/B metrics for variant <strong>${state.config.abVariant}</strong>.</p>
              </div>
            ` : `
              <p class="mt-3 text-sm text-ink-secondary">Preview test mode active. No card or PayPal account is charged.</p>
              <div class="mt-4 rounded-xl border border-subtle bg-surface-alt/70 p-4 text-sm">
                <div class="flex justify-between text-ink-secondary"><span>Subtotal</span><span class="tabular-nums">${S.formatMoney(subtotal)}</span></div>
                <div class="mt-1.5 flex justify-between text-ink-muted"><span>US Printful Standard (Test)</span><span class="tabular-nums">$4.99</span></div>
                <div class="mt-2.5 flex justify-between border-t border-subtle pt-2.5 font-bold text-ink"><span>Total</span><span class="tabular-nums text-accent">${S.formatMoney(subtotal + 499)}</span></div>
              </div>
              <button id="approve-mock-order" class="btn-accent mt-5 w-full rounded-xl py-3.5 text-sm font-semibold">Approve Test ${state.checkoutRail.toUpperCase()} Order</button>
            `}
          </div>
        </div>
      ` : ""}
    `;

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
})();