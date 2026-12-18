import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import { merchandisingRules, themes } from "@/db/schema";

const createRuleSchema = z.object({
  themeId: z.string().uuid(),
  label: z.string().min(2).max(120),
  ruleType: z.enum(["calendar_window", "manual_override", "external_signal"]),
  priority: z.number().int().min(1).max(1000).default(20),
  startMonthDay: z
    .string()
    .regex(/^\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  endMonthDay: z
    .string()
    .regex(/^\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  boostWeight: z.number().int().min(1).max(1000).default(100),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await getDb();
  await ensureSeeded(db);

  const [rules, allThemes] = await Promise.all([
    db
      .select()
      .from(merchandisingRules)
      .orderBy(desc(merchandisingRules.createdAt)),
    db.select().from(themes),
  ]);

  return NextResponse.json({ rules, themes: allThemes });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createRuleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid rule payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (
    parsed.data.ruleType === "calendar_window" &&
    (!parsed.data.startMonthDay || !parsed.data.endMonthDay)
  ) {
    return NextResponse.json(
      { error: "Calendar window rules require startMonthDay and endMonthDay (MM-DD)." },
      { status: 400 }
    );
  }

  const db = await getDb();
  await ensureSeeded(db);

  const [created] = await db
    .insert(merchandisingRules)
    .values({
      themeId: parsed.data.themeId,
      label: parsed.data.label,
      ruleType: parsed.data.ruleType,
      priority: parsed.data.priority,
      startMonthDay: parsed.data.startMonthDay ?? null,
      endMonthDay: parsed.data.endMonthDay ?? null,
      boostWeight: parsed.data.boostWeight,
      isActive: true,
    })
    .returning();

  return NextResponse.json({ rule: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const schema = z.object({
    id: z.string().uuid(),
    isActive: z.boolean().optional(),
    priority: z.number().int().min(1).max(1000).optional(),
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const db = await getDb();
  await ensureSeeded(db);

  const updates: Partial<typeof merchandisingRules.$inferInsert> = {};
  if (parsed.data.isActive !== undefined) updates.isActive = parsed.data.isActive;
  if (parsed.data.priority !== undefined) updates.priority = parsed.data.priority;

  await db
    .update(merchandisingRules)
    .set(updates)
    .where(eq(merchandisingRules.id, parsed.data.id));

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing rule id." }, { status: 400 });
  }

  const db = await getDb();
  await ensureSeeded(db);
  await db.delete(merchandisingRules).where(eq(merchandisingRules.id, id));
  return NextResponse.json({ ok: true });
}
