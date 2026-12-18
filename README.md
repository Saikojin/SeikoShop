# SeikoShop

Dark, moody print-on-demand artwork storefront with automated seasonal and override merchandising, bulk image upload with automatic resizing and watermarking, hybrid fulfillment (Printful direct checkout + external marketplace links), mocked Stripe and PayPal rails, guest order tracking, and weekly theme-boost email digests.

## Quick start (zero paid accounts required)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

On first run, SeikoShop automatically initializes an embedded local PostgreSQL database (PGlite in `.data/pglite`), generates resized and watermarked WebP previews for 9 sample artworks across all themes (`winter`, `spring`, `summer`, `fall`, `us-politics`, `dystopian`, `fantasy`, `unthemed`), and seeds seasonal calendar rules and Printful product templates.

### Studio admin login (local defaults)

- URL: `http://localhost:3000/admin`
- Email: `owner@seikoshop.local`
- Password: `seiko-admin-dev`

Override these in `.env.local` using `.env.example` as a template.

## Safety modes during build and visual tuning

By default, all external paid services run through mock adapters:

- `PAYMENTS_MODE=mock` routes both Stripe and PayPal checkout buttons to `/checkout/mock` where you can simulate payment approval, failure, and duplicate-webhook idempotency with zero real charges.
- `POD_MODE=mock` calculates US shipping rates and creates mock Printful order IDs (`PF-MOCK-...`). Simulate shipments from `/admin` under Orders.
- `EMAIL_MODE=mock` saves order receipts, shipping notifications, and weekly theme digests to the in-app **Mock Inbox** tab in `/admin`.
- `STORAGE_MODE=local` keeps clean high-res masters in `.data/storage/masters` (never exposed publicly) and resized watermarked previews in `.data/storage/public`.

## Switching to Supabase Postgres and Phase 6 Go-Live

1. Copy `.env.example` to `.env.local`.
2. Set `DATABASE_URL` to your Supabase PostgreSQL connection string and run:
   ```bash
   npm run db:push
   npm run db:seed
   ```
3. When ready to accept real payments and submit live Printful orders, configure Stripe, PayPal, Printful, Resend, and Cloudflare R2 keys in `.env.local` and flip the mode variables out of `mock`.

## GitHub Pages static showcase and A/B testing

Every push to `main` runs `.github/workflows/pages.yml` (`npm test`, `npm run typecheck`, `npm run build`, and `npm run build:pages`) and publishes the static showcase to the `gh-pages` branch (`https://saikojin.github.io/SeikoShop/`).

Test layout variants directly via query parameters or the top A/B bar:

- Variant A (Editorial Split): `https://saikojin.github.io/SeikoShop/?ab=editorial`
- Variant B (Grid-First Print Wall): `https://saikojin.github.io/SeikoShop/?ab=grid`
- Variant C (Spotlight Quick-Buy): `https://saikojin.github.io/SeikoShop/?ab=spotlight`
- Date-travel seasonal preview: `https://saikojin.github.io/SeikoShop/?asOf=2027-10-15`

## Verification commands

```bash
npm test
npm run typecheck
npm run build
npm run build:pages
```
