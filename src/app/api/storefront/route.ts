import { NextRequest, NextResponse } from "next/server";
import { getStorefrontData } from "@/lib/queries";

export async function GET(req: NextRequest) {
  const asOfParam = req.nextUrl.searchParams.get("asOf");
  let asOfDate = new Date();

  if (asOfParam) {
    const parsed = new Date(
      asOfParam.length === 10 ? `${asOfParam}T12:00:00Z` : asOfParam
    );
    if (Number.isNaN(parsed.getTime())) {
      return NextResponse.json(
        { error: "Invalid asOf date. Expected YYYY-MM-DD or ISO string." },
        { status: 400 }
      );
    }
    asOfDate = parsed;
  }

  const data = await getStorefrontData(asOfDate);
  return NextResponse.json({
    asOfIso: data.resolution.asOfIso,
    primaryTheme: data.resolution.primaryTheme,
    activeThemes: data.resolution.activeThemes,
    evergreenFallbackUsed: data.resolution.evergreenFallbackUsed,
    featured: data.featured,
  });
}
