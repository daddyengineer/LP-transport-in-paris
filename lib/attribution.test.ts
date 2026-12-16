import assert from "node:assert/strict";
import test from "node:test";
import {
  createFunnelTracker,
  pushBeginCheckout,
  pushEvent,
  pushPurchaseOnce,
  pushQuoteEvent,
  purchaseStorageKey,
  quoteCommercePayload,
  sourcePageOf,
  trackingFields,
  trackingFromBody,
  type KeyValueStore,
} from "./attribution";

type Layer = Record<string, unknown>[];

function memoryStore(): KeyValueStore & { dump: Map<string, string> } {
  const dump = new Map<string, string>();
  return {
    dump,
    getItem(key) {
      return dump.has(key) ? dump.get(key)! : null;
    },
    setItem(key, value) {
      dump.set(key, value);
    },
  };
}

function withWindow(search: string) {
  const dataLayer: Layer = [];
  const previous = globalThis.window;
  Object.assign(globalThis, {
    window: {
      dataLayer,
      location: { search },
      setTimeout: globalThis.setTimeout.bind(globalThis),
    },
  });
  return {
    dataLayer,
    restore() {
      if (previous === undefined) delete (globalThis as { window?: unknown }).window;
      else globalThis.window = previous;
    },
  };
}

test("tracking keeps click ids and utm params and names the page", () => {
  const fields = trackingFields("?gclid=abc&gbraid=br&wbraid=wb&utm_source=google&utm_medium=cpc&utm_campaign=cdg&pickup=ignore&evil=<script>", "cdg-airport-transfer");
  assert.equal(fields.source_page, "cdg-airport-transfer");
  assert.equal(fields.gclid, "abc");
  assert.equal(fields.gbraid, "br");
  assert.equal(fields.wbraid, "wb");
  assert.equal(fields.utm_source, "google");
  assert.equal(fields.utm_medium, "cpc");
  assert.equal(fields.utm_campaign, "cdg");
  assert.equal(fields.pickup, undefined);
  assert.equal(fields["evil"], undefined);
});

test("unknown pages are recorded as home", () => {
  assert.equal(sourcePageOf("not-a-page"), "home");
  assert.equal(trackingFields("", "nope").source_page, "home");
});

test("submission body keeps the same attribution fields", () => {
  const tracked = trackingFromBody({
    service: "airport",
    source_page: "orly-airport-transfer",
    gclid: "click-1",
    utm_source: "google",
    notes: "window seat",
  });
  assert.equal(tracked.source_page, "orly-airport-transfer");
  assert.equal(tracked.attribution, "gclid=click-1&utm_source=google");
});

test("form start and step events push once and do not clear ecommerce", () => {
  const { dataLayer, restore } = withWindow("?gclid=abc&utm_source=google");
  try {
    const funnel = createFunnelTracker("cdg-airport-transfer");
    assert.equal(funnel.once("form_start"), true);
    assert.equal(funnel.once("form_start"), false);
    assert.equal(funnel.once("step1_complete"), true);
    assert.equal(funnel.once("step1_complete"), false);
    assert.equal(funnel.once("step2_complete"), true);
    assert.equal(dataLayer.length, 3);
    assert.deepEqual(dataLayer.map((item) => item.event), ["form_start", "step1_complete", "step2_complete"]);
    assert.equal(dataLayer[0].ecommerce, undefined);
    assert.equal(dataLayer[0].gclid, "abc");
    assert.equal(dataLayer[0].utm_source, "google");
    assert.equal(dataLayer[0].source_page, "cdg-airport-transfer");
    assert.equal(dataLayer[0].email, undefined);
  } finally {
    restore();
  }
});

test("quote_submit stays a single dataLayer push", () => {
  const { dataLayer, restore } = withWindow("?gclid=abc&utm_source=google");
  try {
    pushQuoteEvent("quote_submit", "home");
    assert.equal(dataLayer.length, 1);
    assert.equal(dataLayer[0].event, "quote_submit");
    assert.equal(dataLayer[0].source_page, "home");
    assert.equal(dataLayer[0].gclid, "abc");
    assert.equal(dataLayer[0].utm_source, "google");
    assert.equal(dataLayer[0].ecommerce, undefined);
  } finally {
    restore();
  }
});

test("commerce events clear ecommerce and send a numeric USD value", () => {
  const { dataLayer, restore } = withWindow("?gclid=abc&gbraid=br&utm_source=google&utm_medium=cpc&email=hidden@example.com");
  try {
    const lead = quoteCommercePayload({
      transactionId: "q_edc27601c2304b8e",
      sourcePage: "cdg-airport-transfer",
      search: window.location.search,
      value: 140,
    });
    pushEvent("generate_lead", { ...lead, email: "hidden@example.com", phone: "2125550100", name: "Ann", mobile: "2125550100" });
    assert.deepEqual(dataLayer[0], { ecommerce: null });
    const event = dataLayer[1];
    assert.equal(event.event, "generate_lead");
    assert.equal(event.transaction_id, "q_edc27601c2304b8e");
    assert.equal(event.source_page, "cdg-airport-transfer");
    assert.equal(event.currency, "USD");
    assert.equal(event.value, 140);
    assert.equal(typeof event.value, "number");
    assert.equal(event.gclid, "abc");
    assert.equal(event.gbraid, "br");
    assert.equal(event.utm_source, "google");
    assert.equal(event.utm_medium, "cpc");
    assert.equal(event.email, undefined);
    assert.equal(event.phone, undefined);
    assert.equal(event.name, undefined);
    assert.equal(event.mobile, undefined);
    assert.equal("email" in event, false);
    assert.equal("phone" in event, false);
    assert.equal("name" in event, false);
  } finally {
    restore();
  }
});

test("an unquoted route omits value and still uses USD", () => {
  const payload = quoteCommercePayload({
    transactionId: "q_confirm",
    sourcePage: "versailles-day-trip",
    search: "?utm_campaign=versailles",
    value: null,
  });
  assert.equal(payload.currency, "USD");
  assert.equal(payload.value, undefined);
  assert.equal(payload.source_page, "versailles-day-trip");
  assert.equal(payload.utm_campaign, "versailles");
  assert.equal("value" in payload, false);
});

test("begin_checkout waits for the callback or 1000ms and navigates once", () => {
  const dataLayer: Layer = [];
  let waited = 0;
  let queued: (() => void) | null = null;
  const previous = globalThis.window;
  Object.assign(globalThis, {
    window: {
      dataLayer,
      location: { search: "?gclid=click" },
      setTimeout(fn: () => void, ms: number) {
        waited = ms;
        queued = fn;
        return 1;
      },
    },
  });
  try {
    let visits = 0;
    const payload = quoteCommercePayload({
      transactionId: "q_checkout",
      sourcePage: "home",
      search: "?gclid=click",
      value: 210.5,
    });
    pushBeginCheckout(payload, "https://checkout.stripe.com/c/pay/cs_test_example", () => {
      visits += 1;
    });
    assert.equal(dataLayer[0].ecommerce, null);
    const event = dataLayer[1];
    assert.equal(event.event, "begin_checkout");
    assert.equal(event.transaction_id, "q_checkout");
    assert.equal(event.currency, "USD");
    assert.equal(event.value, 210.5);
    assert.equal(typeof event.value, "number");
    assert.equal(event.source_page, "home");
    assert.equal(event.gclid, "click");
    assert.equal(event.eventTimeout, 1000);
    assert.equal(waited, 1000);
    assert.equal(typeof event.eventCallback, "function");
    (event.eventCallback as () => void)();
    queued?.();
    assert.equal(visits, 1);
  } finally {
    if (previous === undefined) delete (globalThis as { window?: unknown }).window;
    else globalThis.window = previous;
  }
});

test("sessionStorage blocks a second purchase push for the same quote", () => {
  const { dataLayer, restore } = withWindow("");
  const storage = memoryStore();
  const input = {
    quoteId: "q_paid",
    sessionId: "cs_live_example",
    value: 120,
    sourcePage: "orly-airport-transfer",
    attribution: "gclid=abc&utm_source=google",
  };
  try {
    assert.equal(purchaseStorageKey(input.quoteId), "tip_purchase_q_paid");
    assert.equal(pushPurchaseOnce(storage, input), true);
    assert.equal(storage.getItem("tip_purchase_q_paid"), "1");
    const first = dataLayer.filter((item) => item.event === "purchase");
    assert.equal(first.length, 1);
    assert.equal(first[0].transaction_id, "q_paid");
    assert.equal(first[0].stripe_session_id, "cs_live_example");
    assert.equal(first[0].value, 120);
    assert.equal(typeof first[0].value, "number");
    assert.equal(first[0].currency, "USD");
    assert.equal(first[0].source_page, "orly-airport-transfer");
    assert.equal(first[0].gclid, "abc");
    assert.equal(first[0].utm_source, "google");
    assert.equal(first[0].email, undefined);
    assert.equal(first[0].phone, undefined);
    assert.equal(first[0].name, undefined);

    const before = dataLayer.length;
    assert.equal(pushPurchaseOnce(storage, input), false);
    assert.equal(dataLayer.length, before);
    assert.equal(dataLayer.filter((item) => item.event === "purchase").length, 1);

    assert.equal(pushPurchaseOnce(storage, { ...input, quoteId: "q_missing_amount", value: null }), false);
    assert.equal(storage.getItem("tip_purchase_q_missing_amount"), null);
    assert.equal(dataLayer.filter((item) => item.event === "purchase").length, 1);
  } finally {
    restore();
  }
});
