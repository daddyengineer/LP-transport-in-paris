/** Route landing copy and the fares already published on the homepage route cards. */

export const SITE = "https://transportinparis.com";

export const SMS = `sms:+13322961375?body=${encodeURIComponent("Hi, I'd like a private airport transfer in Paris.")}`;

export type RouteFare = { vehicle: string; pax: number; bags: number; usd: number };

export type RoutePage = {
  slug: string;
  eyebrow: string;
  title: string;
  description: string;
  h1: string;
  lede: string;
  checks: string[];
  image: string;
  imageAlt: string;
  meta: string;
  pickup: string;
  dropoff: string;
  service: "airport" | "private";
  bullets: string[];
  mobileFares: RouteFare[];
  desktopFares: RouteFare[];
  benefits: { title: string; body: string }[];
  steps: { title: string; body: string }[];
  faqs: { q: string; a: string }[];
  priceNote: string;
};

const VEHICLES: RouteFare[] = [
  { vehicle: "Compact SUV", pax: 3, bags: 2, usd: 0 },
  { vehicle: "Premium Van", pax: 7, bags: 6, usd: 0 },
  { vehicle: "Big Van", pax: 16, bags: 12, usd: 0 },
];

function fares(amounts: [number, number, number]): RouteFare[] {
  return VEHICLES.map((vehicle, index) => ({ ...vehicle, usd: amounts[index] }));
}

const STEPS = [
  { title: "Tell us the trip", body: "Route, date, passengers, and luggage. The same three-step form as the homepage." },
  { title: "See the fixed USD price", body: "The price is shown after the first step. No meter and no surge at pickup." },
  { title: "Pay and meet your driver", body: "Pay by card, Apple Pay, or Google Pay. Free cancellation up to 24 hours before pickup." },
];

const SHARED_BENEFITS = [
  { title: "Fixed price in USD", body: "The fare is in US dollars and known before you pay. Card, Apple Pay, and Google Pay via Stripe." },
  { title: "English-speaking driver", body: "Chauffeurs for North American travelers, from booking through drop-off." },
];

const FLIGHT_BENEFIT = {
  title: "Flight tracking and 60 min free wait",
  body: "Waiting is free for 60 minutes after landing at CDG and Orly, including when the inbound flight is delayed.",
};

const MEET_BENEFIT = {
  title: "Meet and greet inside arrivals",
  body: "Your driver waits inside the arrivals hall with a name sign, not at the curb outside the terminal.",
};

const SEAT_BENEFIT = {
  title: "Child seats and family vans",
  body: "Infant and booster seats can be requested in the booking notes. Vans cover families who would otherwise need more than one car.",
};

const PAY_FAQ = { q: "Can I pay in USD?", a: "Pay securely by card, Apple Pay, or Google Pay via Stripe. Charged in USD." };
const CANCEL_FAQ = { q: "What's the cancellation policy?", a: "Free cancellation up to 24 hours before pickup." };
const SEAT_FAQ = {
  q: "Can I get a child seat?",
  a: "Yes. Infant and booster seats are available with a minimum fee. Add the children's ages in the notes and we bring the right seat.",
};
const LATE_FAQ = {
  q: "What if my flight is late?",
  a: "We track the flight. Waiting is free for 60 minutes after landing at CDG and Orly, including when the inbound flight is delayed.",
};

const CARD_NOTE = "From prices on the homepage route cards for Compact SUV, Premium Van, and Big Van. The booking form confirms the fixed USD total for your exact addresses.";

export const ROUTE_PAGES: RoutePage[] = [
  {
    slug: "cdg-airport-transfer",
    eyebrow: "Charles de Gaulle (CDG) ↔ Paris",
    title: "Private CDG Airport Transfer to Paris",
    description: "Private CDG airport transfer to or from Paris. Meet and greet inside arrivals, English-speaking driver, flight tracking, and a fixed price in USD.",
    h1: "Private CDG Airport Transfer to Paris",
    lede: "From Charles de Gaulle to your Paris hotel or Airbnb. Meet and greet inside arrivals, English-speaking driver, flight tracking, and 60 minutes free waiting. Fixed price in USD.",
    checks: ["Fixed price", "English-speaking", "Flight tracking"],
    image: "/images/route-cdg.jpg",
    imageAlt: "Aircraft at a jet bridge during sunset",
    meta: "~45–60 min · 30 km / 19 mi",
    pickup: "CDG · Paris Charles de Gaulle Airport",
    dropoff: "Le Marais hotel, Paris",
    service: "airport",
    bullets: ["Meet & greet inside arrivals", "Terminal guide 2E / 2F / 1", "Free waiting if the flight is delayed"],
    mobileFares: fares([140, 210, 360]),
    desktopFares: fares([140, 210, 360]),
    benefits: [SHARED_BENEFITS[0], SHARED_BENEFITS[1], MEET_BENEFIT, FLIGHT_BENEFIT, SEAT_BENEFIT],
    steps: STEPS,
    faqs: [
      { q: "Where does the driver meet me at CDG?", a: "Inside arrivals, with a name sign. A terminal guide for 2E, 2F, and 1 is sent by text before you land." },
      LATE_FAQ,
      SEAT_FAQ,
      PAY_FAQ,
      CANCEL_FAQ,
    ],
    priceNote: CARD_NOTE,
  },
  {
    slug: "orly-airport-transfer",
    eyebrow: "Orly (ORY) ↔ Paris",
    title: "Private Orly Airport Transfer to Paris",
    description: "Private Orly airport transfer to or from Paris. Pickup at Orly 1–4, English-speaking driver, flight tracking, and a fixed price in USD.",
    h1: "Private Orly Airport Transfer to Paris",
    lede: "From Orly to your Paris hotel or Airbnb, or back to the airport. Pickup at Orly 1–4, English-speaking driver, flight tracking, and 60 minutes free waiting. Fixed price in USD.",
    checks: ["Fixed price", "English-speaking", "Flight tracking"],
    image: "/images/route-orly.jpg",
    imageAlt: "Paris Orly terminal at dusk",
    meta: "~35–45 min · 18 km / 11 mi",
    pickup: "ORY · Paris Orly Airport",
    dropoff: "Le Marais hotel, Paris",
    service: "airport",
    bullets: ["Pickup at Orly 1–4", "Intra-Europe and US connections", "Free waiting if the flight is delayed"],
    mobileFares: fares([130, 195, 340]),
    desktopFares: fares([130, 195, 340]),
    benefits: [SHARED_BENEFITS[0], SHARED_BENEFITS[1], MEET_BENEFIT, FLIGHT_BENEFIT, SEAT_BENEFIT],
    steps: STEPS,
    faqs: [
      { q: "Where does the driver meet me at Orly?", a: "Pickup is at Orly terminals 1–4, inside arrivals with a name sign." },
      LATE_FAQ,
      SEAT_FAQ,
      PAY_FAQ,
      CANCEL_FAQ,
    ],
    priceNote: CARD_NOTE,
  },
  {
    slug: "disneyland-paris-transfer",
    eyebrow: "Paris ↔ Disneyland Paris",
    title: "Private Disneyland Paris Transfer",
    description: "Private transfer to Disneyland Paris from your hotel or CDG. Family vans, child seats on request, English-speaking driver, fixed price in USD.",
    h1: "Private Disneyland Paris Transfer",
    lede: "A private ride to Disneyland Paris from your Paris hotel or from CDG. Family vans, child seats on request, English-speaking driver. Fixed price in USD.",
    checks: ["Fixed price", "English-speaking", "Family vans"],
    image: "/images/route-disney.jpg",
    imageAlt: "Disneyland Paris castle lit at night",
    meta: "~45 min · 40 km / 25 mi",
    pickup: "Le Marais hotel, Paris",
    dropoff: "Disneyland Paris",
    service: "private",
    bullets: ["Free child seats, large family vans", "Direct from CDG or your Paris hotel"],
    mobileFares: fares([145, 210, 360]),
    desktopFares: fares([275, 400, 690]),
    benefits: [
      SHARED_BENEFITS[0],
      SHARED_BENEFITS[1],
      SEAT_BENEFIT,
      { title: "One van for the family", body: "Direct from CDG or your Paris hotel, so the group rides together with the luggage." },
    ],
    steps: STEPS,
    faqs: [
      { q: "Can we ride from the airport and from the hotel?", a: "Yes. The homepage route is direct from CDG or from your Paris hotel to Disneyland Paris." },
      SEAT_FAQ,
      { q: "Do you have a van for a family?", a: "Premium Van seats 7. Big Van seats 16. Choose the class that fits your passengers and bags in the booking form." },
      PAY_FAQ,
      CANCEL_FAQ,
    ],
    priceNote: `${CARD_NOTE} The mobile and desktop homepage cards currently list different Disneyland from-prices; this page shows the card that matches your screen.`,
  },
  {
    slug: "versailles-day-trip",
    eyebrow: "Paris ↔ Palace of Versailles",
    title: "Private Versailles Day Trip",
    description: "Private chauffeur day trip to the Palace of Versailles. The driver waits during your visit. Fixed price in USD, English-speaking driver.",
    h1: "Private Versailles Day Trip",
    lede: "A private chauffeur from your Paris hotel to the Palace of Versailles. About 40 minutes each way, and the driver waits during your visit. Fixed price in USD.",
    checks: ["Fixed price", "English-speaking", "Driver waits"],
    image: "/images/route-versailles.jpg",
    imageAlt: "Palace of Versailles courtyard at sunset",
    meta: "Half-day · ~40 min each way",
    pickup: "Le Marais hotel, Paris",
    dropoff: "Palace of Versailles",
    service: "private",
    bullets: ["Driver waits during your visit", "Palace ticket option"],
    mobileFares: fares([115, 165, 290]),
    desktopFares: fares([450, 580, 850]),
    benefits: [
      SHARED_BENEFITS[0],
      SHARED_BENEFITS[1],
      { title: "Driver waits at Versailles", body: "The driver waits during your visit and brings you back to your Paris hotel." },
      SEAT_BENEFIT,
    ],
    steps: STEPS,
    faqs: [
      { q: "Is this a transfer or a day with the driver?", a: "The homepage lists Versailles as a half-day, about 40 minutes each way, with the driver waiting during your visit." },
      { q: "Are palace tickets included?", a: "The homepage route card lists a palace ticket option. Ticket prices are not published here, so the booking form confirms that part." },
      SEAT_FAQ,
      PAY_FAQ,
      CANCEL_FAQ,
    ],
    priceNote: `${CARD_NOTE} The mobile and desktop homepage cards currently list different Versailles from-prices; this page shows the card that matches your screen.`,
  },
];

export const TRANSFER_LINKS = ROUTE_PAGES.map((route) => ({ href: `/${route.slug}`, label: route.title }));

export function routeBySlug(slug: string): RoutePage {
  const route = ROUTE_PAGES.find((item) => item.slug === slug);
  if (!route) throw new Error(`Unknown route ${slug}`);
  return route;
}

export function routeJsonLd(route: RoutePage) {
  const samePrice = route.mobileFares[0].usd === route.desktopFares[0].usd;
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: route.h1,
    description: route.description,
    url: `${SITE}/${route.slug}`,
    serviceType: route.service === "airport" ? "Airport transfer" : "Private chauffeur",
    areaServed: { "@type": "City", name: "Paris" },
    provider: {
      "@type": "LocalBusiness",
      name: "transportinparis.com",
      url: SITE,
      telephone: "+1-332-296-1375",
      email: "bonjour@transportinparis.com",
      address: { "@type": "PostalAddress", addressLocality: "Paris", addressCountry: "FR" },
      identifier: "SIREN 834298242",
    },
    ...(samePrice
      ? { offers: { "@type": "Offer", priceCurrency: "USD", price: String(route.mobileFares[0].usd) } }
      : {}),
  };
}
