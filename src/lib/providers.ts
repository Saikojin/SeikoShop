import crypto from "crypto";
import type { ShippingAddress } from "@/db/schema";
import { mockEmails } from "@/db/schema";
import type { SeikoDb } from "@/db";

export type ShippingRateOption = {
  id: string;
  label: string;
  estimatedDays: string;
  costCents: number;
};

export interface PodProvider {
  readonly name: string;
  readonly isMock: boolean;
  getUsShippingRates(params: {
    itemCount: number;
    address: ShippingAddress;
  }): Promise<ShippingRateOption[]>;
  submitOrder(params: {
    orderNumber: string;
    address: ShippingAddress;
    items: Array<{
      providerVariantId: string;
      quantity: number;
      masterStorageKey: string;
      artworkTitle: string;
    }>;
  }): Promise<{ externalOrderId: string }>;
}

export class MockPodProvider implements PodProvider {
  readonly name = "printful";
  readonly isMock = true;

  async getUsShippingRates(params: {
    itemCount: number;
    address: ShippingAddress;
  }): Promise<ShippingRateOption[]> {
    const extraItems = Math.max(0, params.itemCount - 1);
    return [
      {
        id: "us-standard",
        label: "Printful Standard US Shipping (Mock)",
        estimatedDays: "4 to 7 business days",
        costCents: 499 + extraItems * 125,
      },
      {
        id: "us-express",
        label: "Printful Express US Shipping (Mock)",
        estimatedDays: "2 to 3 business days",
        costCents: 1199 + extraItems * 200,
      },
    ];
  }

  async submitOrder(params: {
    orderNumber: string;
    address: ShippingAddress;
    items: Array<{
      providerVariantId: string;
      quantity: number;
      masterStorageKey: string;
      artworkTitle: string;
    }>;
  }): Promise<{ externalOrderId: string }> {
    const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
    return {
      externalOrderId: `PF-MOCK-${params.orderNumber}-${suffix}`,
    };
  }
}

export function getPodProvider(): PodProvider {
  // Phase 6 switches to PrintfulProvider when POD_MODE=printful
  return new MockPodProvider();
}

export type PaymentRail = "stripe" | "paypal";

export interface PaymentProvider {
  readonly rail: PaymentRail;
  readonly isMock: boolean;
  createCheckoutSession(params: {
    orderId: string;
    orderNumber: string;
    totalCents: number;
    guestEmail: string;
    trackingToken: string;
  }): Promise<{
    externalPaymentId: string;
    redirectUrl: string;
  }>;
}

class MockPaymentProvider implements PaymentProvider {
  readonly isMock = true;
  constructor(public readonly rail: PaymentRail) {}

  async createCheckoutSession(params: {
    orderId: string;
    orderNumber: string;
    totalCents: number;
    guestEmail: string;
    trackingToken: string;
  }): Promise<{ externalPaymentId: string; redirectUrl: string }> {
    const prefix = this.rail === "stripe" ? "cs_mock" : "pp_mock";
    const externalPaymentId = `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
    const redirectUrl = `/checkout/mock?rail=${this.rail}&orderNumber=${encodeURIComponent(
      params.orderNumber
    )}&paymentId=${encodeURIComponent(externalPaymentId)}&token=${encodeURIComponent(
      params.trackingToken
    )}`;
    return { externalPaymentId, redirectUrl };
  }
}

export function getPaymentProvider(rail: PaymentRail): PaymentProvider {
  // Phase 6 switches to live Stripe/PayPal when PAYMENTS_MODE=live
  return new MockPaymentProvider(rail);
}

export function calculateEstimatedUsTaxCents(
  subtotalCents: number,
  stateCode: string
): number {
  const noSalesTaxStates = new Set(["DE", "MT", "NH", "OR"]);
  const normalized = stateCode.trim().toUpperCase();
  if (noSalesTaxStates.has(normalized)) return 0;
  // Deterministic 8.25% placeholder rate in mock mode; Stripe Tax replaces this in Phase 6
  return Math.round(subtotalCents * 0.0825);
}

export function signMockWebhookPayload(body: string): string {
  const secret =
    process.env.SESSION_SECRET ||
    "dev-only-change-me-to-32-plus-chars-secret";
  return crypto.createHmac("sha256", secret).update(body).digest("hex");
}

export function verifyMockWebhookSignature(
  body: string,
  signature: string | null
): boolean {
  if (!signature) return false;
  const expected = signMockWebhookPayload(body);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export type EmailCategory =
  | "order_confirmation"
  | "shipment_update"
  | "weekly_digest";

export async function sendEmailMessage(
  db: SeikoDb,
  params: {
    toEmail: string;
    subject: string;
    category: EmailCategory;
    textBody: string;
    htmlBody: string;
  }
): Promise<{ deliveredVia: "mock" | "resend" }> {
  // In mock mode, persist every outbound email to mock_emails for admin preview
  await db.insert(mockEmails).values({
    toEmail: params.toEmail,
    subject: params.subject,
    category: params.category,
    textBody: params.textBody,
    htmlBody: params.htmlBody,
  });
  return { deliveredVia: "mock" };
}
