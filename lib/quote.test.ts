import assert from "node:assert/strict";
import test from "node:test";
import { checkoutIntent, placeId, priceQuote, suitableVehicle } from "./quote";

test("known routes keep their place and CDG to Paris prices", () => {
  assert.equal(placeId("CDG · Paris Charles de Gaulle Airport"), "cdg");
  assert.equal(placeId("ORY · Paris Orly Airport"), "ory");
  assert.equal(placeId("BVA · Paris Beauvais Airport"), "bva");
  assert.equal(placeId("Disneyland Paris"), "disneyland");
  assert.equal(placeId("Palace of Versailles"), "versailles");
  assert.equal(placeId("Avenue de Versailles"), "versailles");
  assert.equal(placeId("Champagne, Reims"), "champagne");
  assert.equal(placeId("Gare du Nord, Paris"), "gare");
  assert.equal(placeId("Le Marais hotel, Paris"), "paris");
  assert.equal(placeId("Louvre, Paris center"), "paris");

  const prices: Record<string, number> = {
    "compact-suv": 140,
    "economy-van": 175,
    "premium-van": 210,
    "vip-van": 230,
    "luxury-sedan": 300,
    "big-van": 360,
  };
  for (const [vehicleId, usd] of Object.entries(prices)) {
    const quote = priceQuote({
      pickup: "CDG · Paris Charles de Gaulle Airport",
      dropoff: "Le Marais hotel, Paris",
      tripType: "oneway",
      vehicleId,
    });
    assert.equal(quote.status, "quoted");
    if (quote.status === "quoted") assert.equal(quote.usd, usd);
  }
  const roundTrip = priceQuote({
    pickup: "CDG · Paris Charles de Gaulle Airport",
    dropoff: "Le Marais hotel, Paris",
    tripType: "return",
    vehicleId: "compact-suv",
  });
  assert.equal(roundTrip.status, "quoted");
  if (roundTrip.status === "quoted") assert.equal(roundTrip.usd, 280);
});

test("Paris streets, postcodes, arrondissements, and landmarks price as Paris", () => {
  for (const dropoff of [
    "357 rue de Vaugirard",
    "357 Rue de Vaugirard, 75015",
    "canal saint Martin",
    "Canal St-Martin",
    "Latin Quarter",
    "Eiffel Tower",
    "Notre-Dame",
    "75011",
    "75116",
    "15th arrondissement",
    "11e arrondissement",
    "1st arrondissement",
    "rue de Rivoli",
  ]) {
    assert.equal(placeId(dropoff), "paris", dropoff);
    const quote = priceQuote({
      pickup: "CDG · Paris Charles de Gaulle Airport",
      dropoff,
      tripType: "oneway",
      vehicleId: "compact-suv",
    });
    assert.equal(quote.status, "quoted", dropoff);
    if (quote.status === "quoted") assert.equal(quote.usd, 140, dropoff);
  }
});

test("out-of-area places stay unpriced", () => {
  for (const dropoff of ["rouen france", "Rouen", "12 rue de la paix, rouen", "Saint-Germain-en-Laye", "Normandy"]) {
    assert.equal(placeId(dropoff), null, dropoff);
    const quote = priceQuote({
      pickup: "CDG · Paris Charles de Gaulle Airport",
      dropoff,
      tripType: "oneway",
      vehicleId: "compact-suv",
    });
    assert.equal(quote.status, "confirm", dropoff);
    if (quote.status === "confirm") assert.equal(quote.usd, null);
  }
  assert.equal(placeId("rue de Rouen"), "paris");
});

test("the cheapest vehicle that fits is the default", () => {
  assert.equal(suitableVehicle(1, 1).id, "compact-suv");
  assert.equal(suitableVehicle(3, 2).id, "compact-suv");
  assert.equal(suitableVehicle(1, 3).id, "economy-van");
  assert.equal(suitableVehicle(4, 1).id, "economy-van");
  assert.equal(suitableVehicle(7, 6).id, "economy-van");
  assert.equal(suitableVehicle(8, 1).id, "vip-van");
  assert.equal(suitableVehicle(9, 1).id, "big-van");
  assert.equal(suitableVehicle(16, 12).id, "big-van");
  assert.equal(suitableVehicle(1, 1, "premium-van").id, "premium-van");
  assert.equal(suitableVehicle(8, 1, "compact-suv").id, "vip-van");
});

test("checkout intent is pay unless the visitor asks for a quote", () => {
  assert.equal(checkoutIntent(null), "pay");
  assert.equal(checkoutIntent({}), "pay");
  assert.equal(checkoutIntent({ intent: "pay" }), "pay");
  assert.equal(checkoutIntent({ intent: "quote" }), "quote");
  assert.equal(checkoutIntent({ intent: "later" }), "pay");
});
