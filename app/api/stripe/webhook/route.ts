import { NextResponse } from "next/server";
import { deliverPaymentNotices } from "@/lib/notices";
import { markQuotePaid, sheetConfigured } from "@/lib/sheet";
import { handleStripeWebhook, readWebhookSecret } from "@/lib/stripe";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  const payload = await request.text();
  const result = await handleStripeWebhook({
    payload,
    signature: request.headers.get("stripe-signature"),
    secret: readWebhookSecret(),
    markPaid: (quoteId) => (sheetConfigured() ? markQuotePaid(quoteId) : Promise.resolve(false)),
  });
  if (result.status !== 200) return NextResponse.json({ ok: false }, { status: result.status });
  if (result.markedQuoteId) {
    try {
      await deliverPaymentNotices({
        quoteId: result.markedQuoteId,
        amountUsd: result.amountUsd,
        receiptUrl: "",
      });
    } catch {
      console.error("payment notices were not sent");
    }
  }
  return NextResponse.json({ ok: true });
}
