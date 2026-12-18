import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import { orderItems, orders } from "@/db/schema";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await getDb();
  await ensureSeeded(db);

  const [orderRows, itemRows] = await Promise.all([
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(50),
    db.select().from(orderItems),
  ]);

  const itemsByOrder = new Map<string, typeof itemRows>();
  for (const item of itemRows) {
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }

  return NextResponse.json({
    orders: orderRows.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) ?? [],
    })),
  });
}
