import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { getStorefrontSettings } from "@/lib/settings";
import {
  computeLiveWeeklyDigest,
  getAllProductTemplates,
  getAllThemes,
  getEnrichedArtworks,
  getRecentMockEmails,
} from "@/lib/queries";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import {
  externalListings,
  merchandisingRules,
  orderItems,
  orders,
} from "@/db/schema";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const db = await getDb();
  await ensureSeeded(db);

  const [
    artworks,
    themes,
    templates,
    rules,
    extListings,
    orderRows,
    orderItemRows,
    digestReport,
    emails,
    storefrontSettings,
  ] = await Promise.all([
    getEnrichedArtworks(),
    getAllThemes(),
    getAllProductTemplates(),
    db
      .select()
      .from(merchandisingRules)
      .orderBy(desc(merchandisingRules.createdAt)),
    db.select().from(externalListings),
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(50),
    db.select().from(orderItems),
    computeLiveWeeklyDigest(new Date()),
    getRecentMockEmails(25),
    getStorefrontSettings(),
  ]);

  const listingsByArt = new Map<string, typeof extListings>();
  for (const l of extListings) {
    const arr = listingsByArt.get(l.artworkId) ?? [];
    arr.push(l);
    listingsByArt.set(l.artworkId, arr);
  }

  const itemsByOrder = new Map<string, typeof orderItemRows>();
  for (const item of orderItemRows) {
    const arr = itemsByOrder.get(item.orderId) ?? [];
    arr.push(item);
    itemsByOrder.set(item.orderId, arr);
  }

  return (
    <AdminDashboardClient
      adminEmail={session.email}
      initialArtworks={artworks.map((a) => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
        publishedAt: a.publishedAt ? a.publishedAt.toISOString() : null,
        externalListings: listingsByArt.get(a.id) ?? [],
      }))}
      themes={themes}
      templates={templates}
      initialRules={rules.map((r) => ({
        ...r,
        startsAt: r.startsAt ? r.startsAt.toISOString() : null,
        endsAt: r.endsAt ? r.endsAt.toISOString() : null,
      }))}
      initialOrders={orderRows.map((o) => ({
        ...o,
        createdAt: o.createdAt.toISOString(),
        items: itemsByOrder.get(o.id) ?? [],
      }))}
      initialDigest={digestReport}
      initialEmails={emails.map((e) => ({
        ...e,
        createdAt: e.createdAt.toISOString(),
      }))}
      initialSettings={storefrontSettings}
    />
  );
}
