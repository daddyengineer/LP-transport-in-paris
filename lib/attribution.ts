const CLICK_IDS = new Set(["gclid", "gbraid", "wbraid"]);

const SOURCE_PAGES = new Set([
  "home",
  "cdg-airport-transfer",
  "orly-airport-transfer",
  "disneyland-paris-transfer",
  "versailles-day-trip",
]);

const PRIVATE_KEYS = /^(email|e-mail|phone|mobile|name|full_?name|first_?name|last_?name)$/i;

export type QuoteEventName = "quote_submit" | "form_start" | "step1_complete" | "step2_complete";

export type FunnelEventName = "form_start" | "step1_complete" | "step2_complete";

export type PushEventOptions = {
  eventCallback?: () => void;
};

export type KeyValueStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

type DataLayer = Record<string, unknown>[];

function cleanKey(key: string): boolean {
  return /^[a-z0-9_]{1,40}$/i.test(key);
}

export function sourcePageOf(value: string): string {
  return SOURCE_PAGES.has(value) ? value : "home";
}

export function trackingFields(search: string, sourcePage: string): Record<string, string> {
  const raw = search.startsWith("?") ? search.slice(1) : search;
  const params = new URLSearchParams(raw);
  const fields: Record<string, string> = { source_page: sourcePageOf(sourcePage) };
  for (const [key, value] of params) {
    if (!value || !cleanKey(key)) continue;
    if (CLICK_IDS.has(key) || key.startsWith("utm_")) fields[key] = value.slice(0, 200);
  }
  return fields;
}

export function trackingFromBody(body: unknown): { source_page: string; attribution: string } {
  if (!body || typeof body !== "object") return { source_page: "home", attribution: "" };
  const raw = body as Record<string, unknown>;
  const source = typeof raw.source_page === "string" ? sourcePageOf(raw.source_page) : "home";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value !== "string" || !value || !cleanKey(key)) continue;
    if (CLICK_IDS.has(key) || key.startsWith("utm_")) params.set(key, value.slice(0, 200));
  }
  return { source_page: source, attribution: params.toString() };
}

function dataLayer(): DataLayer | null {
  if (typeof window === "undefined") return null;
  const target = window as Window & { dataLayer?: DataLayer };
  if (!Array.isArray(target.dataLayer)) target.dataLayer = [];
  return target.dataLayer;
}

function publicPayload(payload: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (PRIVATE_KEYS.test(key)) continue;
    clean[key] = value;
  }
  return clean;
}

export function pushEvent(name: string, payload: Record<string, unknown> = {}, opts?: PushEventOptions) {
  const layer = dataLayer();
  if (!layer) return;
  layer.push({ ecommerce: null });
  const event: Record<string, unknown> = { event: name, ...publicPayload(payload) };
  if (opts?.eventCallback) {
    event.eventCallback = opts.eventCallback;
    event.eventTimeout = 1000;
  }
  layer.push(event);
}

export function createFunnelTracker(sourcePage: string) {
  const seen = new Set<FunnelEventName>();
  return {
    once(name: FunnelEventName) {
      if (seen.has(name)) return false;
      seen.add(name);
      pushQuoteEvent(name, sourcePage);
      return true;
    },
  };
}

export function pushQuoteEvent(name: QuoteEventName, sourcePage: string, savedSearch = "") {
  if (typeof window === "undefined") return;
  const saved = trackingFields(savedSearch, sourcePage);
  const current = trackingFields(window.location.search, sourcePage);
  const fields = { ...saved, ...current, source_page: current.source_page };
  const layer = dataLayer();
  if (!layer) return;
  layer.push({ event: name, ...fields });
}

export function quoteCommercePayload(input: {
  transactionId: string;
  sourcePage: string;
  search: string;
  value: number | null;
  stripeSessionId?: string;
}): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    transaction_id: input.transactionId,
    ...trackingFields(input.search, input.sourcePage),
    currency: "USD",
  };
  if (typeof input.value === "number" && Number.isFinite(input.value)) payload.value = input.value;
  if (input.stripeSessionId) payload.stripe_session_id = input.stripeSessionId;
  return payload;
}

export function purchaseStorageKey(quoteId: string): string {
  return `tip_purchase_${quoteId}`;
}

export function pushPurchaseOnce(
  storage: KeyValueStore,
  input: { quoteId: string; sessionId: string; value: number | null; sourcePage: string; attribution: string },
): boolean {
  if (!input.quoteId || typeof input.value !== "number" || !Number.isFinite(input.value)) return false;
  const key = purchaseStorageKey(input.quoteId);
  if (storage.getItem(key)) return false;
  storage.setItem(key, "1");
  pushEvent("purchase", quoteCommercePayload({
    transactionId: input.quoteId,
    sourcePage: input.sourcePage,
    search: input.attribution,
    value: input.value,
    stripeSessionId: input.sessionId,
  }));
  return true;
}

export function pushBeginCheckout(payload: Record<string, unknown>, url: string, assign?: (next: string) => void) {
  let moved = false;
  const go = () => {
    if (moved) return;
    moved = true;
    const navigate = assign ?? ((next: string) => window.location.assign(next));
    navigate(url);
  };
  pushEvent("begin_checkout", payload, { eventCallback: go });
  const host = typeof window === "undefined" ? globalThis : window;
  host.setTimeout(go, 1000);
}
