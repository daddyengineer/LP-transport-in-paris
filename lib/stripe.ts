import { createHmac, timingSafeEqual } from "node:crypto";
import { testSecretKey, usdCents } from "@/lib/quote";

export type PaidSession = { id: string; paid: boolean; amountUsd: number | null; quoteId: string; receiptUrl: string; sourcePage: string; attribution: string };

const CHECKOUT_RETURN_HOSTS = new Set([
  "www.transportinparis.com",
  "transportinparis.com",
  "transport-in-paris-production.vercel.app",
]);

function secret(): string | null {
  return testSecretKey(process.env.STRIPE_SECRET_KEY);
}

export function checkoutReturnOrigin(hostHeader: string | null | undefined): string | null {
  const first = (hostHeader ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  if (!first || /[/@\s]/.test(first)) return null;
  const host = first.replace(/:\d+$/, "");
  if (!CHECKOUT_RETURN_HOSTS.has(host)) return null;
  return `https://${host}`;
}

function allowedReturnUrl(value: string, kind: "success" | "cancel"): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password) return false;
  if (!CHECKOUT_RETURN_HOSTS.has(url.hostname)) return false;
  if (kind === "success") {
    return url.pathname === "/quote/success" && url.searchParams.get("session_id") === "{CHECKOUT_SESSION_ID}";
  }
  return url.pathname === "/" && url.hash === "#quote" && url.search === "";
}

export function checkoutConnected(): boolean {
  return secret() !== null;
}

export async function createPaymentSession(input: {
  usd: number; quoteId: string; description: string; email: string; successUrl: string; cancelUrl: string;
  sourcePage?: string; attribution?: string;
}): Promise<string> {
  const key = secret();
  if (!key) throw new Error("checkout-not-connected");
  if (!allowedReturnUrl(input.successUrl, "success") || !allowedReturnUrl(input.cancelUrl, "cancel")) {
    throw new Error("return-url");
  }
  const cents = usdCents(input.usd);
  if (!Number.isInteger(cents) || cents < 50) throw new Error("no-amount");
  const body = new URLSearchParams({
    mode: "payment",
    ui_mode: "hosted_page",
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    customer_email: input.email,
    client_reference_id: input.quoteId,
    "metadata[quote_id]": input.quoteId,
    "metadata[source_page]": (input.sourcePage || "home").slice(0, 80),
    "metadata[attribution]": (input.attribution || "").slice(0, 500),
    billing_address_collection: "auto",
    "phone_number_collection[enabled]": "true",
    "automatic_tax[enabled]": "false",
    allow_promotion_codes: "false",
    submit_type: "auto",
    integration_identifier: "hosted_web_0002",
    origin_context: "web",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(cents),
    "line_items[0][price_data][product_data][name]": "Paris private transfer",
    "line_items[0][price_data][product_data][description]": input.description.slice(0, 500),
  });
  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) {
    console.error("stripe checkout failed", response.status);
    throw new Error("stripe-session");
  }
  const session = (await response.json()) as { url?: string };
  if (!session.url || !session.url.startsWith("https://checkout.stripe.com/")) throw new Error("stripe-session");
  return session.url;
}

function receiptUrl(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const intent = (value as { payment_intent?: unknown }).payment_intent;
  if (!intent || typeof intent !== "object") return "";
  const charge = (intent as { latest_charge?: unknown }).latest_charge;
  if (!charge || typeof charge !== "object") return "";
  const url = (charge as { receipt_url?: unknown }).receipt_url;
  return typeof url === "string" && url.startsWith("https://") ? url : "";
}

async function readReceiptUrl(sessionId: string, key: string): Promise<string> {
  try {
    const response = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}?expand[]=payment_intent.latest_charge`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!response.ok) return "";
    return receiptUrl(await response.json());
  } catch {
    return "";
  }
}

export async function readPaidSession(sessionId: string): Promise<PaidSession | null> {
  if (!/^cs_(?:test|live)_[A-Za-z0-9]+$/.test(sessionId)) return null;
  const key = secret();
  if (!key) return null;
  const response = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!response.ok) {
    console.error("stripe session read failed", response.status);
    return null;
  }
  const session = (await response.json()) as {
    id?: string; payment_status?: string; amount_total?: number | null; currency?: string; metadata?: { quote_id?: string; source_page?: string; attribution?: string };
  };
  const paid = session.payment_status === "paid" && session.currency === "usd";
  return {
    id: session.id || sessionId,
    paid,
    amountUsd: typeof session.amount_total === "number" ? session.amount_total / 100 : null,
    quoteId: session.metadata?.quote_id?.trim() || "",
    sourcePage: session.metadata?.source_page?.trim() || "home",
    attribution: session.metadata?.attribution?.trim() || "",
    receiptUrl: paid ? await readReceiptUrl(sessionId, key) : "",
  };
}

const WEBHOOK_TOLERANCE_SECONDS = 300;
const QUOTE_ID = /^q_[a-f0-9]{16}$/;
const PAID_CHECKOUT_EVENTS = new Set(["checkout.session.completed", "checkout.session.async_payment_succeeded"]);

export type WebhookResult = { status: 200 | 400 | 500; markedQuoteId: string | null; amountUsd: number | null };

export function readWebhookSecret(): string | null {
  let secret = process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? "";
  if (secret.length >= 2) {
    const wrapped = secret[0];
    if ((wrapped === '"' || wrapped === "'") && secret.endsWith(wrapped)) secret = secret.slice(1, -1).trim();
  }
  return secret ? secret : null;
}

export function verifyWebhookSignature(
  payload: string,
  header: string | null | undefined,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  if (!payload || !header || !secret) return false;
  let timestamp = "";
  const signatures: string[] = [];
  for (const part of header.split(",")) {
    const splitAt = part.indexOf("=");
    if (splitAt < 0) continue;
    const key = part.slice(0, splitAt).trim();
    const value = part.slice(splitAt + 1).trim();
    if (key === "t") timestamp = value;
    else if (key === "v1" && /^[a-f0-9]{64}$/.test(value)) signatures.push(value);
  }
  if (!/^\d{1,12}$/.test(timestamp) || signatures.length === 0) return false;
  const sentAt = Number(timestamp);
  if (nowSeconds - sentAt > WEBHOOK_TOLERANCE_SECONDS) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`, "utf8").digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  return signatures.some((candidate) => {
    const actual = Buffer.from(candidate, "utf8");
    return actual.length === expectedBuf.length && timingSafeEqual(actual, expectedBuf);
  });
}

function quoteIdOf(value: unknown): string {
  if (typeof value !== "string") return "";
  const id = value.trim();
  return QUOTE_ID.test(id) ? id : "";
}

export function paidQuoteFromCheckoutEvent(payload: string): { quoteId: string; amountUsd: number | null } | null {
  let event: unknown;
  try {
    event = JSON.parse(payload);
  } catch {
    return null;
  }
  if (!event || typeof event !== "object") return null;
  const eventType = (event as { type?: unknown }).type;
  if (typeof eventType !== "string" || !PAID_CHECKOUT_EVENTS.has(eventType)) return null;
  const session = (event as { data?: { object?: unknown } }).data?.object;
  if (!session || typeof session !== "object") return null;
  const record = session as {
    payment_status?: unknown;
    currency?: unknown;
    amount_total?: unknown;
    client_reference_id?: unknown;
    metadata?: { quote_id?: unknown };
  };
  if (record.payment_status !== "paid" || record.currency !== "usd") return null;
  const quoteId = quoteIdOf(record.metadata?.quote_id) || quoteIdOf(record.client_reference_id);
  if (!quoteId) return null;
  const amountUsd = typeof record.amount_total === "number" && Number.isFinite(record.amount_total) ? record.amount_total / 100 : null;
  return { quoteId, amountUsd };
}


function paidSessionWithoutQuote(payload: string): boolean {
  try {
    const event = JSON.parse(payload) as { data?: { object?: { payment_status?: unknown; currency?: unknown; client_reference_id?: unknown; metadata?: { quote_id?: unknown } } } };
    const record = event.data?.object;
    if (!record || record.payment_status !== "paid" || record.currency !== "usd") return false;
    return !quoteIdOf(record.metadata?.quote_id) && !quoteIdOf(record.client_reference_id);
  } catch {
    return false;
  }
}

export async function handleStripeWebhook(input: {
  payload: string;
  signature: string | null;
  secret: string | null;
  nowSeconds?: number;
  markPaid: (quoteId: string) => Promise<boolean>;
}): Promise<WebhookResult> {
  const ignored: WebhookResult = { status: 200, markedQuoteId: null, amountUsd: null };
  if (!input.secret) {
    console.error("stripe webhook secret is missing");
    return { status: 500, markedQuoteId: null, amountUsd: null };
  }
  if (!verifyWebhookSignature(input.payload, input.signature, input.secret, input.nowSeconds)) {
    console.error("stripe webhook signature was rejected");
    return { status: 400, markedQuoteId: null, amountUsd: null };
  }
  let eventType = "";
  try {
    const parsed = JSON.parse(input.payload) as { type?: unknown };
    eventType = typeof parsed.type === "string" ? parsed.type : "";
  } catch {
    return { status: 400, markedQuoteId: null, amountUsd: null };
  }
  if (!PAID_CHECKOUT_EVENTS.has(eventType)) return ignored;
  const completed = paidQuoteFromCheckoutEvent(input.payload);
  if (!completed) {
    if (paidSessionWithoutQuote(input.payload)) console.error("stripe webhook completed session has no quote id");
    return ignored;
  }
  try {
    const marked = await input.markPaid(completed.quoteId);
    if (!marked) {
      console.error("stripe webhook did not mark the quote paid");
      return { status: 500, markedQuoteId: null, amountUsd: null };
    }
  } catch {
    console.error("stripe webhook did not mark the quote paid");
    return { status: 500, markedQuoteId: null, amountUsd: null };
  }
  return { status: 200, markedQuoteId: completed.quoteId, amountUsd: completed.amountUsd };
}
