import sharp from "sharp";

export type ProcessedImageResult = {
  widthPx: number;
  heightPx: number;
  hasAlpha: boolean;
  previewBuffer: Buffer;
  previewWidthPx: number;
  previewHeightPx: number;
};

export type ProductEligibility = {
  templateId: string;
  slug: string;
  label: string;
  eligible: boolean;
  reason: string | null;
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildWatermarkSvg(width: number, height: number, text: string): Buffer {
  const safeText = escapeXml(text.toUpperCase());
  const fontSize = Math.max(16, Math.round(Math.min(width, height) * 0.042));
  const stepX = Math.max(220, Math.round(fontSize * 9));
  const stepY = Math.max(170, Math.round(fontSize * 6.5));

  const marks: string[] = [];
  for (let y = -height * 0.25; y < height * 1.25; y += stepY) {
    for (let x = -width * 0.25; x < width * 1.25; x += stepX) {
      marks.push(
        `<text x="${Math.round(x)}" y="${Math.round(y)}" transform="rotate(-24 ${Math.round(x)} ${Math.round(y)})" fill="rgba(250,247,242,0.16)" stroke="rgba(8,8,10,0.22)" stroke-width="0.7" font-family="Georgia, serif" font-size="${fontSize}" letter-spacing="4">${safeText}</text>`
      );
    }
  }

  const badgeSize = Math.max(12, Math.round(width * 0.018));
  const badgePadding = Math.round(badgeSize * 1.1);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${marks.join("\n")}
    <text x="${width - badgePadding}" y="${height - badgePadding}" text-anchor="end" fill="rgba(250,247,242,0.58)" stroke="rgba(8,8,10,0.55)" stroke-width="0.8" font-family="sans-serif" font-size="${badgeSize}" letter-spacing="3">© ${safeText}</text>
  </svg>`;

  return Buffer.from(svg, "utf8");
}

export async function processUploadedArtwork(
  masterBuffer: Buffer,
  options?: { maxPreviewWidth?: number; watermarkText?: string }
): Promise<ProcessedImageResult> {
  const maxPreviewWidth = options?.maxPreviewWidth ?? 1200;
  const watermarkText =
    options?.watermarkText || process.env.WATERMARK_TEXT || "SEIKOSHOP";

  const image = sharp(masterBuffer, { failOn: "error" });
  const meta = await image.metadata();

  if (!meta.width || !meta.height) {
    throw new Error("Uploaded file is not a valid readable image.");
  }

  const resizedPipeline = sharp(masterBuffer)
    .rotate()
    .resize({
      width: maxPreviewWidth,
      height: maxPreviewWidth,
      fit: "inside",
      withoutEnlargement: true,
    });

  const { data: resizedBuffer, info: resizedInfo } = await resizedPipeline
    .png()
    .toBuffer({ resolveWithObject: true });

  const watermarkOverlay = buildWatermarkSvg(
    resizedInfo.width,
    resizedInfo.height,
    watermarkText
  );

  const previewBuffer = await sharp(resizedBuffer)
    .composite([{ input: watermarkOverlay, gravity: "northwest" }])
    .webp({ quality: 84 })
    .toBuffer();

  return {
    widthPx: meta.width,
    heightPx: meta.height,
    hasAlpha: Boolean(meta.hasAlpha),
    previewBuffer,
    previewWidthPx: resizedInfo.width,
    previewHeightPx: resizedInfo.height,
  };
}

export function evaluateProductEligibility(
  artwork: { widthPx: number; heightPx: number; hasAlpha: boolean },
  templates: Array<{
    id: string;
    slug: string;
    label: string;
    minWidthPx: number;
    minHeightPx: number;
    requiresAlpha: boolean;
  }>
): ProductEligibility[] {
  return templates.map((tpl) => {
    const reasons: string[] = [];
    if (artwork.widthPx < tpl.minWidthPx || artwork.heightPx < tpl.minHeightPx) {
      reasons.push(
        `Needs at least ${tpl.minWidthPx}x${tpl.minHeightPx}px (file is ${artwork.widthPx}x${artwork.heightPx}px)`
      );
    }
    if (tpl.requiresAlpha && !artwork.hasAlpha) {
      reasons.push("Transparent PNG recommended for die-cut edges");
    }
    return {
      templateId: tpl.id,
      slug: tpl.slug,
      label: tpl.label,
      eligible: reasons.length === 0,
      reason: reasons.length > 0 ? reasons.join("; ") : null,
    };
  });
}

export function slugifyTitle(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || "artwork";
}
