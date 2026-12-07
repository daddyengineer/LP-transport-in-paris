const CLICK_IDS = new Set(["gclid", "gbraid", "wbraid"]);

const SOURCE_PAGES = new Set([
  "home",
  "cdg-airport-transfer",
  "orly-airport-transfer",
  "disneyland-paris-transfer",
  "versailles-day-trip",
]);

export type QuoteEventName = "quote_submit" | "quote_success";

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

export function pushQuoteEvent(name: QuoteEventName, sourcePage: string, savedSearch = "") {
  if (typeof window === "undefined") return;
  const saved = trackingFields(savedSearch, sourcePage);
  const current = trackingFields(window.location.search, sourcePage);
  const fields = { ...saved, ...current, source_page: current.source_page };
  const target = window as Window & { dataLayer?: Record<string, string>[] };
  const dataLayer = target.dataLayer ?? [];
  dataLayer.push({ event: name, ...fields });
  target.dataLayer = dataLayer;
}
