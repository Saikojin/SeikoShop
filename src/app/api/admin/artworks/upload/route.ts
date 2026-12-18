import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { inArray } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed-data";
import {
  artworks,
  artworkProducts,
  artworkThemes,
  productTemplates,
  themes,
} from "@/db/schema";
import {
  evaluateProductEligibility,
  processUploadedArtwork,
  slugifyTitle,
} from "@/lib/image-pipeline";
import { getPublicPreviewUrl, putObject } from "@/lib/storage";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const files = formData
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (files.length === 0) {
    return NextResponse.json(
      { error: "Select at least one image file to upload." },
      { status: 400 }
    );
  }

  const themeSlugsRaw = String(formData.get("themeSlugs") || "").trim();
  const requestedSlugs = themeSlugsRaw
    ? themeSlugsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const publishImmediately = formData.get("publishImmediately") === "true";

  const db = await getDb();
  await ensureSeeded(db);

  const [allTemplates, matchedThemes] = await Promise.all([
    db.select().from(productTemplates),
    requestedSlugs.length > 0
      ? db.select().from(themes).where(inArray(themes.slug, requestedSlugs))
      : Promise.resolve([]),
  ]);

  const results: Array<{
    id: string;
    slug: string;
    title: string;
    previewUrl: string;
    widthPx: number;
    heightPx: number;
    status: string;
    eligibility: ReturnType<typeof evaluateProductEligibility>;
  }> = [];
  const errors: Array<{ fileName: string; message: string }> = [];

  for (const file of files) {
    try {
      const arrayBuf = await file.arrayBuffer();
      const masterBuffer = Buffer.from(arrayBuf);
      const processed = await processUploadedArtwork(masterBuffer);

      const baseTitle = file.name
        .replace(/\.[^.]+$/, "")
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .trim();

      const uniqueSuffix = crypto.randomBytes(3).toString("hex");
      const slug = `${slugifyTitle(file.name)}-${uniqueSuffix}`;
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const masterKey = `masters/${slug}.${ext}`;
      const previewKey = `previews/${slug}.webp`;

      await putObject("masters", masterKey, masterBuffer);
      await putObject("public", previewKey, processed.previewBuffer);

      const [inserted] = await db
        .insert(artworks)
        .values({
          slug,
          title: baseTitle || `Untitled ${uniqueSuffix}`,
          description: "",
          masterStorageKey: masterKey,
          previewStorageKey: previewKey,
          widthPx: processed.widthPx,
          heightPx: processed.heightPx,
          hasAlpha: processed.hasAlpha,
          status: publishImmediately ? "published" : "draft",
          publishedAt: publishImmediately ? new Date() : null,
        })
        .returning();

      for (const theme of matchedThemes) {
        await db
          .insert(artworkThemes)
          .values({
            artworkId: inserted.id,
            themeId: theme.id,
            tagSource: "manual",
          })
          .onConflictDoNothing();
      }

      const eligibility = evaluateProductEligibility(
        {
          widthPx: processed.widthPx,
          heightPx: processed.heightPx,
          hasAlpha: processed.hasAlpha,
        },
        allTemplates
      );

      for (const check of eligibility) {
        await db
          .insert(artworkProducts)
          .values({
            artworkId: inserted.id,
            productTemplateId: check.templateId,
            mockupStatus: "ready",
            isEnabled: check.eligible,
          })
          .onConflictDoNothing();
      }

      results.push({
        id: inserted.id,
        slug: inserted.slug,
        title: inserted.title,
        previewUrl: getPublicPreviewUrl(previewKey),
        widthPx: inserted.widthPx,
        heightPx: inserted.heightPx,
        status: inserted.status,
        eligibility,
      });
    } catch (err) {
      errors.push({
        fileName: file.name,
        message: err instanceof Error ? err.message : "Failed to process image",
      });
    }
  }

  return NextResponse.json({
    uploadedCount: results.length,
    results,
    errors,
  });
}
