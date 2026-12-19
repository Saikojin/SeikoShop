import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const artworks = pgTable(
  "artworks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    masterStorageKey: text("master_storage_key").notNull(),
    previewStorageKey: text("preview_storage_key").notNull(),
    widthPx: integer("width_px").notNull(),
    heightPx: integer("height_px").notNull(),
    hasAlpha: boolean("has_alpha").notNull().default(false),
    status: text("status", { enum: ["draft", "published", "archived"] })
      .notNull()
      .default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("artworks_slug_idx").on(table.slug),
    index("artworks_status_idx").on(table.status),
    index("artworks_created_at_idx").on(table.createdAt),
  ]
);

export const themes = pgTable(
  "themes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    themeType: text("theme_type", {
      enum: ["seasonal", "topical", "evergreen"],
    })
      .notNull()
      .default("topical"),
    description: text("description").notNull().default(""),
    accentHex: text("accent_hex").notNull().default("#c9823c"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("themes_slug_idx").on(table.slug)]
);

export const artworkThemes = pgTable(
  "artwork_themes",
  {
    artworkId: uuid("artwork_id")
      .notNull()
      .references(() => artworks.id, { onDelete: "cascade" }),
    themeId: uuid("theme_id")
      .notNull()
      .references(() => themes.id, { onDelete: "cascade" }),
    tagSource: text("tag_source", { enum: ["manual", "ai_approved"] })
      .notNull()
      .default("manual"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.artworkId, table.themeId] }),
    index("artwork_themes_theme_idx").on(table.themeId),
  ]
);

export const merchandisingRules = pgTable(
  "merchandising_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    themeId: uuid("theme_id")
      .notNull()
      .references(() => themes.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    ruleType: text("rule_type", {
      enum: ["calendar_window", "manual_override", "external_signal"],
    }).notNull(),
    priority: integer("priority").notNull().default(10),
    startMonthDay: text("start_month_day"), // Format: MM-DD
    endMonthDay: text("end_month_day"), // Format: MM-DD
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    boostWeight: integer("boost_weight").notNull().default(100),
    isActive: boolean("is_active").notNull().default(true),
    sourceMetadata: jsonb("source_metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("merch_rules_active_idx").on(table.isActive),
    index("merch_rules_theme_idx").on(table.themeId),
  ]
);

export const productTemplates = pgTable(
  "product_templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    podProvider: text("pod_provider").notNull().default("printful"),
    providerVariantId: text("provider_variant_id").notNull(),
    label: text("label").notNull(),
    category: text("category", { enum: ["sticker", "print", "other"] }).notNull(),
    dimensionsLabel: text("dimensions_label").notNull(),
    baseCostCents: integer("base_cost_cents").notNull(),
    retailPriceCents: integer("retail_price_cents").notNull(),
    minWidthPx: integer("min_width_px").notNull(),
    minHeightPx: integer("min_height_px").notNull(),
    requiresAlpha: boolean("requires_alpha").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
  },
  (table) => [uniqueIndex("product_templates_slug_idx").on(table.slug)]
);

export const artworkProducts = pgTable(
  "artwork_products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    artworkId: uuid("artwork_id")
      .notNull()
      .references(() => artworks.id, { onDelete: "cascade" }),
    productTemplateId: uuid("product_template_id")
      .notNull()
      .references(() => productTemplates.id, { onDelete: "cascade" }),
    mockupStorageKey: text("mockup_storage_key"),
    mockupStatus: text("mockup_status", {
      enum: ["pending", "ready", "failed"],
    })
      .notNull()
      .default("ready"),
    priceOverrideCents: integer("price_override_cents"),
    isEnabled: boolean("is_enabled").notNull().default(true),
  },
  (table) => [
    uniqueIndex("artwork_products_unique_idx").on(
      table.artworkId,
      table.productTemplateId
    ),
    index("artwork_products_artwork_idx").on(table.artworkId),
  ]
);

export const externalListings = pgTable(
  "external_listings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    artworkId: uuid("artwork_id")
      .notNull()
      .references(() => artworks.id, { onDelete: "cascade" }),
    marketplace: text("marketplace", {
      enum: ["redbubble", "inprnt", "society6", "other"],
    }).notNull(),
    label: text("label").notNull(),
    externalUrl: text("external_url").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("external_listings_artwork_idx").on(table.artworkId)]
);

export type ShippingAddress = {
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: "US";
};

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderNumber: text("order_number").notNull(),
    guestEmail: text("guest_email").notNull(),
    trackingTokenHash: text("tracking_token_hash").notNull(),
    shippingAddress: jsonb("shipping_address")
      .$type<ShippingAddress>()
      .notNull(),
    shippingMethodLabel: text("shipping_method_label").notNull(),
    paymentProvider: text("payment_provider", {
      enum: ["stripe", "paypal"],
    }).notNull(),
    paymentExternalId: text("payment_external_id"),
    podProvider: text("pod_provider").notNull().default("printful"),
    podExternalId: text("pod_external_id"),
    status: text("status", {
      enum: [
        "draft",
        "payment_pending",
        "paid",
        "pod_submitted",
        "shipped",
        "delivered",
        "failed",
        "refunded",
      ],
    })
      .notNull()
      .default("payment_pending"),
    subtotalCents: integer("subtotal_cents").notNull(),
    shippingCents: integer("shipping_cents").notNull(),
    taxCents: integer("tax_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    trackingNumber: text("tracking_number"),
    trackingUrl: text("tracking_url"),
    isMockOrder: boolean("is_mock_order").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("orders_number_idx").on(table.orderNumber),
    uniqueIndex("orders_payment_ext_idx").on(table.paymentExternalId),
    index("orders_status_idx").on(table.status),
    index("orders_guest_email_idx").on(table.guestEmail),
  ]
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    artworkId: uuid("artwork_id")
      .notNull()
      .references(() => artworks.id, { onDelete: "restrict" }),
    productTemplateId: uuid("product_template_id")
      .notNull()
      .references(() => productTemplates.id, { onDelete: "restrict" }),
    artworkTitle: text("artwork_title").notNull(),
    productLabel: text("product_label").notNull(),
    quantity: integer("quantity").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    matchedThemeSlug: text("matched_theme_slug"),
  },
  (table) => [index("order_items_order_idx").on(table.orderId)]
);

export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventType: text("event_type", {
      enum: [
        "artwork_view",
        "product_select",
        "add_to_cart",
        "checkout_start",
        "order_complete",
        "external_click",
      ],
    }).notNull(),
    artworkId: uuid("artwork_id").references(() => artworks.id, {
      onDelete: "set null",
    }),
    themeSlug: text("theme_slug"),
    externalListingId: uuid("external_listing_id").references(
      () => externalListings.id,
      { onDelete: "set null" }
    ),
    sessionHash: text("session_hash").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("analytics_created_at_idx").on(table.createdAt),
    index("analytics_theme_idx").on(table.themeSlug),
    index("analytics_artwork_idx").on(table.artworkId),
    index("analytics_event_type_idx").on(table.eventType),
  ]
);

export const digestRuns = pgTable(
  "digest_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
    periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
    recipientEmail: text("recipient_email").notNull(),
    summaryJson: jsonb("summary_json").$type<Record<string, unknown>>().notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("digest_runs_period_idx").on(table.periodStart, table.periodEnd),
  ]
);

export const mockEmails = pgTable(
  "mock_emails",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    toEmail: text("to_email").notNull(),
    subject: text("subject").notNull(),
    category: text("category", {
      enum: ["order_confirmation", "shipment_update", "weekly_digest"],
    }).notNull(),
    textBody: text("text_body").notNull(),
    htmlBody: text("html_body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("mock_emails_created_at_idx").on(table.createdAt)]
);

export const storefrontSettings = pgTable("storefront_settings", {
  id: text("id").primaryKey(), // singleton row "default"
  mood: text("mood").notNull().default("auto"),
  abVariant: text("ab_variant", {
    enum: ["editorial", "grid", "spotlight"],
  })
    .notNull()
    .default("editorial"),
  asOfDateOverride: text("as_of_date_override").notNull().default(""),
  pinThemeSlug: text("pin_theme_slug").notNull().default(""),
  filterThemeSlug: text("filter_theme_slug").notNull().default("all"),
  showMockPaymentsBadge: boolean("show_mock_payments_badge")
    .notNull()
    .default(false),
  showCardThemeTags: boolean("show_card_theme_tags").notNull().default(false),
  showThemeFilterPills: boolean("show_theme_filter_pills")
    .notNull()
    .default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
