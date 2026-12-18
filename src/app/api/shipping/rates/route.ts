import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPodProvider } from "@/lib/providers";

const rateSchema = z.object({
  itemCount: z.number().int().min(1).max(100),
  address: z.object({
    fullName: z.string().min(1),
    line1: z.string().min(1),
    line2: z.string().optional(),
    city: z.string().min(1),
    state: z.string().length(2),
    postalCode: z.string().min(5).max(10),
    country: z.literal("US"),
  }),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = rateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid US shipping address and item count are required." },
      { status: 400 }
    );
  }

  const pod = getPodProvider();
  const rates = await pod.getUsShippingRates(parsed.data);
  return NextResponse.json({
    provider: pod.name,
    isMock: pod.isMock,
    rates,
  });
}
