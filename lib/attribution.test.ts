import assert from "node:assert/strict";
import test from "node:test";
import { sourcePageOf, trackingFields, trackingFromBody } from "./attribution";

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
