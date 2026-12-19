import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { getStorefrontSettings, updateStorefrontSettings } from "@/lib/settings";
import { VALID_MOOD_SELECTIONS, type MoodSelection } from "@/lib/moods";

const patchSchema = z.object({
  mood: z
    .string()
    .refine((v) => VALID_MOOD_SELECTIONS.has(v), "Unsupported mood selection")
    .optional(),
  abVariant: z.enum(["editorial", "grid", "spotlight"]).optional(),
  asOfDateOverride: z
    .string()
    .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Invalid date")
    .optional(),
  pinThemeSlug: z.string().max(64).optional(),
  filterThemeSlug: z.string().max(64).optional(),
  showMockPaymentsBadge: z.boolean().optional(),
  showCardThemeTags: z.boolean().optional(),
  showThemeFilterPills: z.boolean().optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settings = await getStorefrontSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid settings payload" },
      { status: 400 }
    );
  }

  const settings = await updateStorefrontSettings({
    ...parsed.data,
    mood: parsed.data.mood as MoodSelection | undefined,
  });

  return NextResponse.json({ settings });
}
