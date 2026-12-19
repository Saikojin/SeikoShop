export const INIT_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS artworks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  master_storage_key TEXT NOT NULL,
  preview_storage_key TEXT NOT NULL,
  width_px INTEGER NOT NULL,
  height_px INTEGER NOT NULL,
  has_alpha BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS artworks_slug_idx ON artworks(slug);
CREATE INDEX IF NOT EXISTS artworks_status_idx ON artworks(status);
CREATE INDEX IF NOT EXISTS artworks_created_at_idx ON artworks(created_at);

CREATE TABLE IF NOT EXISTS themes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  theme_type TEXT NOT NULL DEFAULT 'topical',
  description TEXT NOT NULL DEFAULT '',
  accent_hex TEXT NOT NULL DEFAULT '#c9823c',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS themes_slug_idx ON themes(slug);

CREATE TABLE IF NOT EXISTS artwork_themes (
  artwork_id UUID NOT NULL REFERENCES artworks(id) ON DELETE CASCADE,
  theme_id UUID NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
  tag_source TEXT NOT NULL DEFAULT 'manual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (artwork_id, theme_id)
);
CREATE INDEX IF NOT EXISTS artwork_themes_theme_idx ON artwork_themes(theme_id);

CREATE TABLE IF NOT EXISTS merchandising_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  theme_id UUID NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  rule_type TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 10,
  start_month_day TEXT,
  end_month_day TEXT,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  boost_weight INTEGER NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  source_metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS merch_rules_active_idx ON merchandising_rules(is_active);
CREATE INDEX IF NOT EXISTS merch_rules_theme_idx ON merchandising_rules(theme_id);

CREATE TABLE IF NOT EXISTS product_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL,
  pod_provider TEXT NOT NULL DEFAULT 'printful',
  provider_variant_id TEXT NOT NULL,
  label TEXT NOT NULL,
  category TEXT NOT NULL,
  dimensions_label TEXT NOT NULL,
  base_cost_cents INTEGER NOT NULL,
  retail_price_cents INTEGER NOT NULL,
  min_width_px INTEGER NOT NULL,
  min_height_px INTEGER NOT NULL,
  requires_alpha BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE UNIQUE INDEX IF NOT EXISTS product_templates_slug_idx ON product_templates(slug);

CREATE TABLE IF NOT EXISTS artwork_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artwork_id UUID NOT NULL REFERENCES artworks(id) ON DELETE CASCADE,
  product_template_id UUID NOT NULL REFERENCES product_templates(id) ON DELETE CASCADE,
  mockup_storage_key TEXT,
  mockup_status TEXT NOT NULL DEFAULT 'ready',
  price_override_cents INTEGER,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE UNIQUE INDEX IF NOT EXISTS artwork_products_unique_idx ON artwork_products(artwork_id, product_template_id);
CREATE INDEX IF NOT EXISTS artwork_products_artwork_idx ON artwork_products(artwork_id);

CREATE TABLE IF NOT EXISTS external_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artwork_id UUID NOT NULL REFERENCES artworks(id) ON DELETE CASCADE,
  marketplace TEXT NOT NULL,
  label TEXT NOT NULL,
  external_url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS external_listings_artwork_idx ON external_listings(artwork_id);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  tracking_token_hash TEXT NOT NULL,
  shipping_address JSONB NOT NULL,
  shipping_method_label TEXT NOT NULL,
  payment_provider TEXT NOT NULL,
  payment_external_id TEXT,
  pod_provider TEXT NOT NULL DEFAULT 'printful',
  pod_external_id TEXT,
  status TEXT NOT NULL DEFAULT 'payment_pending',
  subtotal_cents INTEGER NOT NULL,
  shipping_cents INTEGER NOT NULL,
  tax_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  tracking_number TEXT,
  tracking_url TEXT,
  is_mock_order BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS orders_number_idx ON orders(order_number);
CREATE UNIQUE INDEX IF NOT EXISTS orders_payment_ext_idx ON orders(payment_external_id);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);
CREATE INDEX IF NOT EXISTS orders_guest_email_idx ON orders(guest_email);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  artwork_id UUID NOT NULL REFERENCES artworks(id) ON DELETE RESTRICT,
  product_template_id UUID NOT NULL REFERENCES product_templates(id) ON DELETE RESTRICT,
  artwork_title TEXT NOT NULL,
  product_label TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price_cents INTEGER NOT NULL,
  matched_theme_slug TEXT
);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id);

CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  artwork_id UUID REFERENCES artworks(id) ON DELETE SET NULL,
  theme_slug TEXT,
  external_listing_id UUID REFERENCES external_listings(id) ON DELETE SET NULL,
  session_hash TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS analytics_created_at_idx ON analytics_events(created_at);
CREATE INDEX IF NOT EXISTS analytics_theme_idx ON analytics_events(theme_slug);
CREATE INDEX IF NOT EXISTS analytics_artwork_idx ON analytics_events(artwork_id);
CREATE INDEX IF NOT EXISTS analytics_event_type_idx ON analytics_events(event_type);

CREATE TABLE IF NOT EXISTS digest_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  recipient_email TEXT NOT NULL,
  summary_json JSONB NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS digest_runs_period_idx ON digest_runs(period_start, period_end);

CREATE TABLE IF NOT EXISTS mock_emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  category TEXT NOT NULL,
  text_body TEXT NOT NULL,
  html_body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS mock_emails_created_at_idx ON mock_emails(created_at);

CREATE TABLE IF NOT EXISTS storefront_settings (
  id TEXT PRIMARY KEY,
  mood TEXT NOT NULL DEFAULT 'auto',
  ab_variant TEXT NOT NULL DEFAULT 'editorial',
  as_of_date_override TEXT NOT NULL DEFAULT '',
  pin_theme_slug TEXT NOT NULL DEFAULT '',
  filter_theme_slug TEXT NOT NULL DEFAULT 'all',
  show_mock_payments_badge BOOLEAN NOT NULL DEFAULT FALSE,
  show_card_theme_tags BOOLEAN NOT NULL DEFAULT FALSE,
  show_theme_filter_pills BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;
