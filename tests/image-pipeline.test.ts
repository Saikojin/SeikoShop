import { describe, expect, it } from "vitest";
import sharp from "sharp";
import {
  evaluateProductEligibility,
  processUploadedArtwork,
} from "@/lib/image-pipeline";

describe("image-pipeline", () => {
  it("resizes large images to <=1200px WebP and stamps a visible watermark", async () => {
    const master = await sharp({
      create: {
        width: 2400,
        height: 1800,
        channels: 4,
        background: { r: 20, g: 24, b: 36, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const result = await processUploadedArtwork(master, {
      maxPreviewWidth: 1000,
      watermarkText: "SEIKOSHOP",
    });

    expect(result.widthPx).toBe(2400);
    expect(result.heightPx).toBe(1800);
    expect(result.hasAlpha).toBe(true);
    expect(result.previewWidthPx).toBe(1000);
    expect(result.previewHeightPx).toBe(750);

    const previewMeta = await sharp(result.previewBuffer).metadata();
    expect(previewMeta.format).toBe("webp");
    expect(previewMeta.width).toBe(1000);

    // Compare against an un-watermarked resize to prove watermark actually modified pixels
    const plainWebp = await sharp(master)
      .resize({ width: 1000, height: 1000, fit: "inside" })
      .webp({ quality: 84 })
      .toBuffer();

    expect(Buffer.compare(result.previewBuffer, plainWebp)).not.toBe(0);
  });

  it("flags templates whose resolution exceeds the uploaded file", () => {
    const checks = evaluateProductEligibility(
      { widthPx: 1100, heightPx: 1100, hasAlpha: false },
      [
        {
          id: "1",
          slug: "sticker-3x3",
          label: "3x3 Sticker",
          minWidthPx: 900,
          minHeightPx: 900,
          requiresAlpha: false,
        },
        {
          id: "2",
          slug: "print-18x24",
          label: "18x24 Print",
          minWidthPx: 2000,
          minHeightPx: 2000,
          requiresAlpha: false,
        },
      ]
    );

    expect(checks[0].eligible).toBe(true);
    expect(checks[1].eligible).toBe(false);
    expect(checks[1].reason).toContain("2000x2000px");
  });
});
