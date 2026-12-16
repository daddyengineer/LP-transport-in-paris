import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { testSecretKey } from "./quote";
import { checkoutConnected, checkoutReturnOrigin, createPaymentSession, handleStripeWebhook, readPaidSession, readWebhookSecret, verifyWebhookSignature } from "./stripe";

test("secret key accepts sk and rk test and live secrets", () => {
  assert.equal(testSecretKey("sk_test_abc123"), "sk_test_abc123");
  assert.equal(testSecretKey("  sk_live_abc123  "), "sk_live_abc123");
  assert.equal(testSecretKey("pk_live_abc123"), null);
  assert.equal(testSecretKey("pk_test_abc123"), null);
  assert.equal(testSecretKey("rk_live_abc123"), "rk_live_abc123");
  assert.equal(testSecretKey("rk_test_abc123"), "rk_test_abc123");
  assert.equal(testSecretKey("sk_test_"), null);
  assert.equal(testSecretKey("sk_live_not a key"), null);
  assert.equal(testSecretKey(undefined), null);
});

test("return origin is limited to the production hosts", () => {
  assert.equal(checkoutReturnOrigin("www.transportinparis.com"), "https://www.transportinparis.com");
  assert.equal(checkoutReturnOrigin("TransportInParis.com:443"), "https://transportinparis.com");
  assert.equal(
    checkoutReturnOrigin("transport-in-paris-production.vercel.app, evil.example"),
    "https://transport-in-paris-production.vercel.app",
  );
  assert.equal(checkoutReturnOrigin("localhost:3000"), null);
  assert.equal(checkoutReturnOrigin("www.transportinparis.com.evil.example"), null);
  assert.equal(checkoutReturnOrigin("preview-transport-in-paris-production.vercel.app"), null);
});

test("checkout session ids accept test and live, and reject anything else", async () => {
  const previousKey = process.env.STRIPE_SECRET_KEY;
  const previousFetch = globalThis.fetch;
  process.env.STRIPE_SECRET_KEY = "sk_live_abc123";
  globalThis.fetch = (async () => new Response(JSON.stringify({
    id: "cs_live_abc123",
    payment_status: "paid",
    amount_total: 12000,
    currency: "usd",
    metadata: { quote_id: "q_abc" },
  }), { status: 200, headers: { "Content-Type": "application/json" } })) as typeof fetch;
  try {
    const live = await readPaidSession("cs_live_abc123");
    assert.equal(live?.paid, true);
    assert.equal(live?.quoteId, "q_abc");
    assert.equal(live?.amountUsd, 120);
    process.env.STRIPE_SECRET_KEY = "sk_test_abc123";
    const testSession = await readPaidSession("cs_test_abc123");
    assert.equal(testSession?.paid, true);
    assert.equal(await readPaidSession("pi_test_abc123"), null);
    assert.equal(await readPaidSession("cs_live_"), null);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousKey == null) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = previousKey;
  }
});

test("hosted checkout is payment mode in USD and refuses other return hosts", async () => {
  const previousKey = process.env.STRIPE_SECRET_KEY;
  const previousFetch = globalThis.fetch;
  process.env.STRIPE_SECRET_KEY = "sk_test_abc123";
  let calls = 0;
  let sent = "";
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    calls += 1;
    sent = String(init?.body ?? "");
    return new Response(JSON.stringify({ url: "https://checkout.stripe.com/c/pay/cs_test_abc123" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;
  try {
    const url = await createPaymentSession({
      usd: 120,
      quoteId: "q_test",
      description: "CDG to Paris",
      email: "guest@example.com",
      successUrl: "https://www.transportinparis.com/quote/success?session_id={CHECKOUT_SESSION_ID}",
      cancelUrl: "https://www.transportinparis.com/#quote",
    });
    assert.equal(url, "https://checkout.stripe.com/c/pay/cs_test_abc123");
    assert.equal(calls, 1);
    assert.match(sent, /(?:^|&)mode=payment(?:&|$)/);
    assert.match(sent, /(?:^|&)ui_mode=hosted_page(?:&|$)/);
    assert.match(sent, /(?:^|&)billing_address_collection=auto(?:&|$)/);
    assert.match(sent, /phone_number_collection%5Benabled%5D=true(?:&|$)/);
    assert.match(sent, /automatic_tax%5Benabled%5D=false(?:&|$)/);
    assert.match(sent, /(?:^|&)allow_promotion_codes=false(?:&|$)/);
    assert.match(sent, /(?:^|&)submit_type=auto(?:&|$)/);
    assert.match(sent, /(?:^|&)integration_identifier=hosted_web_0002(?:&|$)/);
    assert.match(sent, /(?:^|&)origin_context=web(?:&|$)/);
    assert.doesNotMatch(sent, /payment_method_collection/);
    assert.match(sent, /price_data%5D%5Bcurrency%5D=usd(?:&|$)/);
    assert.match(sent, /metadata%5Bquote_id%5D=q_test(?:&|$)/);
    await assert.rejects(
      () => createPaymentSession({
        usd: 120,
        quoteId: "q_test",
        description: "CDG to Paris",
        email: "guest@example.com",
        successUrl: "https://evil.example/quote/success?session_id={CHECKOUT_SESSION_ID}",
        cancelUrl: "https://www.transportinparis.com/#quote",
      }),
      /return-url/,
    );
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousKey == null) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = previousKey;
  }
});

const WEBHOOK_SECRET = "whsec_test_secretvalue";
const PAID_QUOTE = "q_0123456789abcdef";

function webhookSignature(payload: string, secret: string, timestamp: number): string {
  const signed = createHmac("sha256", secret).update(`${timestamp}.${payload}`, "utf8").digest("hex");
  return `t=${timestamp},v1=${signed}`;
}

test("webhook signature accepts a current v1 signature and rejects a bad one", () => {
  const payload = '{"type":"checkout.session.completed"}';
  const now = 1_700_000_000;
  const header = webhookSignature(payload, WEBHOOK_SECRET, now);
  assert.equal(verifyWebhookSignature(payload, header, WEBHOOK_SECRET, now), true);
  assert.equal(verifyWebhookSignature(payload + " ", header, WEBHOOK_SECRET, now), false);
  assert.equal(verifyWebhookSignature(payload, header.replace(/v1=[a-f0-9]+/, `v1=${"ab".repeat(32)}`), WEBHOOK_SECRET, now), false);
  assert.equal(verifyWebhookSignature(payload, null, WEBHOOK_SECRET, now), false);
  assert.equal(verifyWebhookSignature(payload, header, WEBHOOK_SECRET, now + 301), false);
  assert.equal(verifyWebhookSignature(payload, `${header},v1=${"cd".repeat(32)}`, WEBHOOK_SECRET, now), true);
});

test("a missing webhook secret returns 500 and is not logged", async () => {
  const previous = process.env.STRIPE_WEBHOOK_SECRET;
  const lines: string[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => {
    lines.push(args.map(String).join(" "));
  };
  try {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    assert.equal(readWebhookSecret(), null);
    process.env.STRIPE_WEBHOOK_SECRET = `"${WEBHOOK_SECRET}"`;
    assert.equal(readWebhookSecret(), WEBHOOK_SECRET);
    const result = await handleStripeWebhook({
      payload: "{}",
      signature: null,
      secret: null,
      markPaid: async () => true,
    });
    assert.equal(result.status, 500);
    const logged = lines.join("\n");
    assert.match(logged, /stripe webhook secret is missing/);
    assert.equal(logged.includes(WEBHOOK_SECRET), false);
    assert.equal(logged.includes("whsec_"), false);
  } finally {
    console.error = original;
    if (previous == null) delete process.env.STRIPE_WEBHOOK_SECRET;
    else process.env.STRIPE_WEBHOOK_SECRET = previous;
  }
});

test("a signed async payment success marks the same quote paid", async () => {
  const now = 1_700_000_000;
  const payload = JSON.stringify({
    type: "checkout.session.async_payment_succeeded",
    data: {
      object: {
        payment_status: "paid",
        currency: "usd",
        amount_total: 14000,
        metadata: { quote_id: PAID_QUOTE },
      },
    },
  });
  const marked: string[] = [];
  const result = await handleStripeWebhook({
    payload,
    signature: webhookSignature(payload, WEBHOOK_SECRET, now),
    secret: WEBHOOK_SECRET,
    nowSeconds: now,
    markPaid: async (quoteId) => {
      marked.push(quoteId);
      return true;
    },
  });
  assert.equal(result.status, 200);
  assert.equal(result.markedQuoteId, PAID_QUOTE);
  assert.equal(result.amountUsd, 140);
  assert.deepEqual(marked, [PAID_QUOTE]);
});

test("a signed checkout.session.completed marks the quote paid once", async () => {
  const now = 1_700_000_000;
  const payload = JSON.stringify({
    type: "checkout.session.completed",
    data: {
      object: {
        payment_status: "paid",
        currency: "usd",
        amount_total: 14000,
        metadata: { quote_id: PAID_QUOTE },
        client_reference_id: "q_fedcba9876543210",
      },
    },
  });
  const sheet = new Map<string, string>();
  let writes = 0;
  const markPaid = async (quoteId: string) => {
    if (sheet.get(quoteId) === "paid") return true;
    writes += 1;
    sheet.set(quoteId, "paid");
    return true;
  };
  const lines: string[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => {
    lines.push(args.map(String).join(" "));
  };
  try {
    const first = await handleStripeWebhook({
      payload,
      signature: webhookSignature(payload, WEBHOOK_SECRET, now),
      secret: WEBHOOK_SECRET,
      nowSeconds: now,
      markPaid,
    });
    assert.equal(first.status, 200);
    assert.equal(first.markedQuoteId, PAID_QUOTE);
    assert.equal(first.amountUsd, 140);
    assert.equal(sheet.get(PAID_QUOTE), "paid");
    const second = await handleStripeWebhook({
      payload,
      signature: webhookSignature(payload, WEBHOOK_SECRET, now),
      secret: WEBHOOK_SECRET,
      nowSeconds: now,
      markPaid,
    });
    assert.equal(second.status, 200);
    assert.equal(second.markedQuoteId, PAID_QUOTE);
    assert.equal(writes, 1);

    let calls = 0;
    const bad = await handleStripeWebhook({
      payload,
      signature: webhookSignature(payload, "whsec_other_value", now),
      secret: WEBHOOK_SECRET,
      nowSeconds: now,
      markPaid: async () => {
        calls += 1;
        return true;
      },
    });
    assert.equal(bad.status, 400);
    assert.equal(bad.markedQuoteId, null);
    assert.equal(calls, 0);

    const other = JSON.stringify({ type: "payment_intent.succeeded", data: { object: {} } });
    const ignored = await handleStripeWebhook({
      payload: other,
      signature: webhookSignature(other, WEBHOOK_SECRET, now),
      secret: WEBHOOK_SECRET,
      nowSeconds: now,
      markPaid: async () => {
        calls += 1;
        return true;
      },
    });
    assert.equal(ignored.status, 200);
    assert.equal(ignored.markedQuoteId, null);
    assert.equal(calls, 0);

    const unpaid = JSON.stringify({
      type: "checkout.session.completed",
      data: { object: { payment_status: "unpaid", currency: "usd", metadata: { quote_id: PAID_QUOTE }, client_reference_id: PAID_QUOTE } },
    });
    const notPaid = await handleStripeWebhook({
      payload: unpaid,
      signature: webhookSignature(unpaid, WEBHOOK_SECRET, now),
      secret: WEBHOOK_SECRET,
      nowSeconds: now,
      markPaid,
    });
    assert.equal(notPaid.status, 200);
    assert.equal(notPaid.markedQuoteId, null);
    assert.equal(writes, 1);

    const fallbackPayload = JSON.stringify({
      type: "checkout.session.completed",
      data: {
        object: {
          payment_status: "paid",
          currency: "usd",
          amount_total: 14000,
          metadata: {},
          client_reference_id: "q_fedcba9876543210",
        },
      },
    });
    const fallback = await handleStripeWebhook({
      payload: fallbackPayload,
      signature: webhookSignature(fallbackPayload, WEBHOOK_SECRET, now),
      secret: WEBHOOK_SECRET,
      nowSeconds: now,
      markPaid,
    });
    assert.equal(fallback.status, 200);
    assert.equal(fallback.markedQuoteId, "q_fedcba9876543210");
    assert.equal(sheet.get("q_fedcba9876543210"), "paid");
    const logged = lines.join("\n");
    assert.equal(logged.includes(WEBHOOK_SECRET), false);
    assert.equal(logged.includes("14000"), false);
  } finally {
    console.error = original;
  }
});
