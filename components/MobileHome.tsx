"use client";

import { useRef, useState } from "react";
import { QuoteForm, type QuoteFormHandle } from "@/components/quote/QuoteForm";
import { MobileLogo as Logo } from "@/components/site/Logo";
import { MobileFooter, MobileNav } from "@/components/site/MobileChrome";
import photos from "./photos.json";

type Photo = { src: string; w: number; h: number; sizes: string; jpg: string; webp: string; avif: string };
const PHOTO = photos as Record<string, Photo>;

const SMS = `sms:+13322961375?body=${encodeURIComponent("Hi, I'd like a private airport transfer in Paris.")}`;

const FLEET = [
  { id: "premium-van", name: "Premium Van", model: "Mercedes V-Class or similar", pax: 7, bags: 6, fromPrice: 210, priorPrice: 220, badges: ["Minimum fee", "Wi-Fi", "Family"], image: "/images/fleet-premium-van.jpg", alt: "Black Mercedes V-Class" },
  { id: "vip-van", name: "VIP Van", model: "Mercedes Sprinter or similar", pax: 8, bags: 8, fromPrice: 230, priorPrice: 230, badges: ["Minimum fee", "Water", "Family"], image: "/images/fleet-vip-van.jpg", alt: "Black Mercedes Sprinter" },
  { id: "economy-van", name: "Economy Van", model: "Nissan Primastar or similar", pax: 7, bags: 6, fromPrice: 175, priorPrice: 200, badges: ["Minimum fee", "Water", "Family"], image: "/images/fleet-economy-van.jpg", alt: "Black economy van" },
  { id: "compact-suv", name: "Compact SUV", model: "Lexus RX / Peugeot 5008 or similar", pax: 3, bags: 2, fromPrice: 140, priorPrice: 170, badges: ["Minimum fee", "Couple"], image: "/images/fleet-compact-suv.jpg", alt: "Black compact SUV" },
  { id: "big-van", name: "Big Van", model: "Mercedes Sprinter or similar", pax: 16, bags: 12, fromPrice: 360, priorPrice: 330, badges: ["Big group", "Minimum fee", "Water"], image: "/images/fleet-vip-van.jpg", alt: "Black group van" },
  { id: "luxury-sedan", name: "Luxury Sedan", model: "Mercedes E-Class or similar", pax: 3, bags: 2, fromPrice: 300, priorPrice: 400, badges: ["Water", "Wi-Fi", "Couple"], image: "/images/fleet-luxury-sedan.jpg", alt: "Black Mercedes sedan" },
] as const;

const ROUTES = [
  { id: "cdg", href: "/cdg-airport-transfer", title: "CDG (Charles de Gaulle)", meta: "~45–60 min · 30 km / 19 mi", filter: "CDG", fares: [140, 210, 360], bullets: ["Meet & greet inside arrivals", "Terminal guide 2E / 2F / 1", "Free waiting if flight is delayed"], pickup: "CDG · Paris Charles de Gaulle Airport", dropoff: "Le Marais hotel, Paris", service: "airport", thumb: "/images/route-cdg.jpg", alt: "Aircraft at a jet bridge during sunset" },
  { id: "ory", href: "/orly-airport-transfer", title: "Orly (ORY)", meta: "~35–45 min · 18 km / 11 mi", filter: "Orly", fares: [130, 195, 340], bullets: ["Pickup at Orly 1–4", "Intra-Europe & US connections"], pickup: "ORY · Paris Orly Airport", dropoff: "Le Marais hotel, Paris", service: "airport", thumb: "/images/route-orly.jpg", alt: "Paris Orly terminal at dusk" },
  { id: "bva", title: "Beauvais (BVA)", meta: "~75–90 min · 85 km / 53 mi", filter: "Beauvais", fares: [240, 320, 520], bullets: ["Far more comfortable than the shuttle bus", "Door-to-door, fixed price"], pickup: "BVA · Paris Beauvais Airport", dropoff: "Le Marais hotel, Paris", service: "airport", thumb: "/images/route-beauvais.jpg", alt: "Beauvais airport terminal and control tower" },
  { id: "disney", href: "/disneyland-paris-transfer", title: "Disneyland Paris", meta: "~45 min · 40 km / 25 mi", filter: "Disneyland", fares: [275, 400, 690], bullets: ["Child seats, minimum fee, large family vans", "Direct from CDG or your Paris hotel"], pickup: "Le Marais hotel, Paris", dropoff: "Disneyland Paris", service: "private", thumb: "/images/route-disney.jpg", alt: "Disneyland Paris castle lit at night" },
  { id: "versailles", href: "/versailles-day-trip", title: "Versailles", meta: "Half-day · ~40 min each way", filter: "Versailles", fares: [450, 580, 850], bullets: ["Driver waits during your visit", "Palace ticket option"], pickup: "Le Marais hotel, Paris", dropoff: "Palace of Versailles", service: "private", thumb: "/images/route-versailles.jpg", alt: "Palace of Versailles courtyard at sunset" },
  { id: "normandy", title: "Normandy (Omaha Beach Memorial)", meta: "Full day · ~3 h each way", filter: "Normandy", fares: [1050, 1350, 1950], bullets: ["D-Day beaches & American Cemetery", "A favorite with US travelers"], pickup: "Le Marais hotel, Paris", dropoff: "Normandy American Cemetery", service: "private", thumb: "/images/route-normandy.jpg", alt: "Omaha Beach memorial sculpture on the sand" },
] as const;

const FILTERS = ["All", "CDG", "Orly", "Beauvais", "Disneyland", "Versailles", "Normandy"];

const REVIEWS = [
  { id: "sarah", quote: "He was right there with my name!", name: "Matt, New York", trip: "Private Trip · Mont Saint-Michel", duration: "0:32", video: "/videos/review-sarah.71f0d5fd.mp4" },
  { id: "millers", quote: "Car seats ready for both kids.", name: "Adam, Chicago", trip: "Airport Transfer CDG", duration: "0:41", video: "/videos/review-millers.b7937428.mp4" },
  { id: "james", quote: "Unforgettable D-Day tour.", name: "Sarah, Toronto", trip: "Private Trip · Normandy", duration: "0:28", video: "/videos/review-james.23ad4b43.mp4" },
];

const FAQ = [
  { q: "Which vehicle fits my luggage?", a: "Sedan: 2–3 suitcases. V-Class: 6–7. Minibus for groups. Enter your bags in the form and we suggest a class." },
  { q: "How do I get the Printemps shopping perks?", a: "Once your booking is confirmed, we email and text you one invitation per passenger. Show it at the Printemps Salon, 4th floor, Women’s store. Valid until 31 Dec 2026." },
  { q: "How long does Beauvais / Normandy take?", a: "Beauvais is about 75–90 minutes (85 km) from central Paris. A Normandy day is a full day, about 3 hours each way to the D-Day beaches and the American Cemetery." },
  { q: "Do I tip the driver?", a: "Tipping is welcome and never required. A common thank-you from North American travelers is about 5–10% in cash." },
  { q: "Can I get a child seat?", a: "Yes. Infant and booster seats are available with a minimum fee. Add the children’s ages in the notes and we bring the right seat." },
  { q: "What if my flight is late?", a: "We track the flight. Waiting is free for 60 minutes after landing at CDG and Orly, including when the inbound flight is delayed." },
  { q: "Can I pay in USD?", a: "Pay securely by card, Apple Pay or Google Pay via Stripe. Charged in USD." },
  { q: "What's the cancellation policy?", a: "Free cancellation up to 24 hours before pickup." },
  { q: "Why not just use Uber?", a: "From the airport, a private transfer is a fixed price, a meet and greet inside arrivals, and a vehicle sized for the luggage. Rideshare pickup is outside the terminal, and the fare can surge." },
];

const COMPARE = [
  ["Pickup", "Outside the terminal, queue", "Meet & greet inside arrivals"],
  ["Price", "Surge at peak times", "Fixed, known before you pay"],
  ["Luggage", "2+ suitcases often won’t fit", "Sized to your vehicle class"],
  ["Child seat", "Rarely available", "Bookable, very minimum fee"],
  ["Flight delay", "May be cancelled / re-charged", "Free waiting + flight tracking"],
  ["Language", "Varies by driver", "English-speaking chauffeur"],
  ["Payment", "Foreign cards sometimes rejected", "Stripe · Apple Pay · Google Pay · Amex"],
  ["Groups", "Often 2–3 separate cars", "One van for everyone"],
];


function showStill(node: HTMLVideoElement | null) {
  if (!node || node.dataset.framed === "1") return;
  const frame = () => {
    if (node.dataset.framed === "1" || node.readyState < 1) return;
    node.dataset.framed = "1";
    if (node.currentTime < 0.2) node.currentTime = 0.4;
  };
  if (node.readyState >= 1) frame();
  else node.addEventListener("loadedmetadata", frame, { once: true });
}

function Picture({ src, alt, className, priority }: { src: string; alt: string; className?: string; priority?: boolean }) {
  const photo = PHOTO[src];
  if (!photo) return <img className={className} src={src} alt={alt} />;
  return (
    <picture>
      <source type="image/avif" srcSet={photo.avif} sizes="100vw" />
      <source type="image/webp" srcSet={photo.webp} sizes="100vw" />
      <img className={className} src={photo.src} alt={alt} width={photo.w} height={photo.h} sizes="100vw" srcSet={photo.jpg} decoding="async" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} />
    </picture>
  );
}

function money(usd: number) {
  return `$${usd.toLocaleString("en-US")}`;
}

export default function MobileHome() {
  const quoteRef = useRef<QuoteFormHandle>(null);
  const [vehicleId, setVehicleId] = useState("premium-van");
  const [filter, setFilter] = useState("All");
  const [openFaq, setOpenFaq] = useState<number[]>([0, 1]);
  const [fineOpen, setFineOpen] = useState(true);
  const [playing, setPlaying] = useState("");
  const [dot, setDot] = useState(0);
  const shownRoutes = ROUTES.filter((route) => filter === "All" || route.filter === filter);

  function go(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function bookRoute(route: (typeof ROUTES)[number]) {
    quoteRef.current?.patch({ service: route.service, pickup: route.pickup, dropoff: route.dropoff }, { step: 1 });
    go("m-quote");
  }

  return (
    <div className="mobile-home">
      <MobileNav onHomeClick={(event, id) => { event.preventDefault(); go(id); }} />

      <section className="m-hero" id="m-hero" data-section="hero">
        <div className="m-heroMedia" aria-hidden="true">
          <div className="m-heroWash" />
          <Picture src="/images/hero.jpg" alt="" priority />
          <div className="m-heroTint" />
        </div>
        <p className="m-pill">Christmas & New Year 2026 — booking open</p>
        <p className="m-greenPill">Free Printemps VIP Shopping Pass</p>
        <h1>Paris Made Effortless</h1>
        <p className="m-lead">Private airport transfers &amp; chauffeurs for North American travelers. Fixed price in USD, English-speaking drivers, we track your flight.</p>
        <div className="m-stack">
          <a className="m-btn" href="#m-quote" onClick={(event) => { event.preventDefault(); go("m-quote"); }}>Book Now !</a>
          <a className="m-btn m-btnLight" href={SMS}><img src="/icons/sms.svg" alt="" width={20} height={20} />Text us</a>
        </div>
        <p className="m-checks"><span>✓ Fixed price</span><span>✓ English-speaking</span><span>✓ Flight tracking</span></p>
      </section>

      <section className="m-section" id="m-services" data-section="services">
        <h2>How can we help in Paris?</h2>
        <button className="m-service" type="button" onClick={() => { quoteRef.current?.patch({ service: "airport" }); go("m-quote"); }}>
          <span className="m-serviceThumb"><Picture src="/images/service-airport.jpg" alt="Chauffeur beside a black van at the airport" /></span>
          <span><strong>Airport Transfer</strong><p>CDG, Orly, Beauvais ↔ hotel or Airbnb.</p><em>from $140  ·  Learn more →</em></span>
        </button>
        <p className="m-moreLinks"><a href="/cdg-airport-transfer">CDG airport transfer</a><a href="/orly-airport-transfer">Orly airport transfer</a></p>
        <button className="m-service" type="button" onClick={() => { quoteRef.current?.patch({ service: "hourly" }); go("m-quote"); }}>
          <span className="m-serviceThumb"><Picture src="/images/service-chauffeur.jpg" alt="Travelers with a chauffeur near the Eiffel Tower" /></span>
          <span><strong>Private Chauffeur</strong><p>Hourly driver — dinners, shopping, evenings.</p><em>from $115  ·  Learn more →</em></span>
        </button>
        <button className="m-service" type="button" onClick={() => { quoteRef.current?.patch({ service: "private" }); go("m-quote"); }}>
          <span className="m-serviceThumb"><Picture src="/images/service-trip.jpg" alt="Travelers beside a van at the Arc de Triomphe" /></span>
          <span><strong>Private Trip</strong><p>Versailles, Normandy, Champagne, Disneyland.</p><em>from $450  ·  Learn more →</em></span>
        </button>
        <p className="m-moreLinks"><a href="/disneyland-paris-transfer">Disneyland Paris transfer</a><a href="/versailles-day-trip">Versailles day trip</a></p>
        <div className="m-meet">
          <strong>Meet & Greet at CDG</strong>
          <p>1. Your driver tracks your flight and waits inside arrivals with a name sign.</p>
          <p>2. 60 min free waiting after landing — no extra charge if your flight is late.</p>
          <p>3. Terminal guide for 2E, 2F and 1 sent by text before you land.</p>
        </div>
      </section>

      <section className="m-section m-fleet" id="m-fleet" data-section="fleet">
        <h2>Choose your vehicle</h2>
        <p className="m-ribbon">Peak season, book early now !</p>
        <div className="m-fleetList">
          {FLEET.map((item) => {
            const selected = item.id === vehicleId;
            return (
              <article
                className={selected ? "m-fleetCard isOn" : "m-fleetCard"}
                key={item.id}
                onClick={() => setVehicleId(item.id)}
              >
                <div className={item.id === "compact-suv" ? "m-fleetPhoto isFlipped" : "m-fleetPhoto"}><Picture src={item.image} alt={item.alt} /></div>
                <div className="m-fleetBody">
                  <div className="m-badges">{item.badges.map((badge) => <span key={badge}>{badge}</span>)}</div>
                  <p className="m-priceLine"><small>from</small><b>{money(item.fromPrice)}</b><span className="m-per">/ transfer</span></p>
                  <div className="m-fleetCopy">
                    <p className="m-cap"><span>Pax: {item.pax}</span><span>Bags: {item.bags}</span></p>
                    <h3>{item.name}</h3>
                    <p className="m-model">{item.model}</p>
                  </div>
                  <div className="m-fleetActions">
                    {selected ? <span className="m-selected">✓ Selected</span> : <button className="m-select" type="button" onClick={(event) => { event.stopPropagation(); setVehicleId(item.id); }}>Select</button>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="m-section m-holiday" data-section="holiday">
        <h2>Holiday slots are limited Nov–Dec</h2>
        <p>Peak dates sell out first — book early for Christmas & New Year.</p>
        <div className="m-chips"><span>Peak: Dec 24–26</span><span>Dec 31–Jan 1</span></div>
        <button className="m-btn" type="button" onClick={() => go("m-quote")}>Check availability</button>
      </section>

      <section className="m-section m-printemps" id="m-printemps" data-section="printemps">
        <div className="m-greenBar" />
        <p className="m-exclusive">Exclusive offers</p>
        <h2>Your ride comes with a VIP shopping day at Printemps Haussmann</h2>
        <div className="m-photoStrip">
          <Picture src="/images/printemps-club.jpg" alt="Le Club Printemps campaign" />
          <Picture src="/images/printemps-fashion.jpg" alt="Printemps fashion look" />
        </div>
        <div className="m-logoCard">
          <div className="m-wordmark"><Picture src="/images/printemps-wordmark.png" alt="Printemps" /></div>
          <div>
            <span className="m-club">Le Club Printemps</span>
            <strong>Printemps Haussmann · 64 bd Haussmann</strong>
            <span className="m-invite">One invitation per passenger</span>
          </div>
        </div>
        <div className="m-benefits">
          <div className="m-benefit m-b1"><i>✦</i>Access to our private lounges</div>
          <div className="m-benefit m-b2"><i aria-hidden="true"><img src="/icons/printemps-fingerprint.svg" alt="" width={24} height={24} /></i>Personal Shopping by appointment</div>
          <div className="m-benefit m-b3"><i>%</i>A 5% saving on eligible purchases*</div>
          <div className="m-benefit m-b4"><i>↺</i>Priority Tax Refund at the Salon Personal Shopping</div>
        </div>
        <p className="m-fine">*One-time offer upon subscription to the Printemps loyalty program.</p>
        <div className="m-fineCard">
          <button className="m-fineHead" type="button" aria-expanded={fineOpen} onClick={() => setFineOpen((open) => !open)}>
            Fine print & how to redeem <span>{fineOpen ? "–" : "+"}</span>
          </button>
          {fineOpen ? (
            <>
              <p>Show your invitation at the Printemps Salon, 4th floor, Women’s store. Valid until 31 Dec 2026; some exclusions may apply.</p>
              <p className="m-ux">UX: tap + to expand full terms (48h Personal Shopping booking, Club Printemps, opening hours).</p>
            </>
          ) : null}
        </div>
        <button className="m-btn" type="button" onClick={() => go("m-quote")}>Get Exclusive Offer</button>
      </section>

      <section className="m-section m-uber" id="m-compare" data-section="compare">
        <h2>Uber vs transportinparis from CDG</h2>
        <p>What most US travelers wish they knew before landing.</p>
        <div className="m-table">
          <div className="m-row">
            <div className="m-cell">Airport → Paris</div>
            <div className="m-cell m-uberCell"><strong>Uber / rideshare</strong></div>
            <div className="m-headTip">
              <Logo dark />
              <span className="m-rec">Recommended</span>
              <p><span className="m-stars">★★★★★</span> <span className="m-score">5.0</span></p>
            </div>
          </div>
          {COMPARE.map((row) => (
            <div className="m-row" key={row[0]}>
              <div className="m-cell m-feature">{row[0]}</div>
              <div className="m-cell m-uberCell"><b className="m-x">✕</b> {row[1]}</div>
              <div className="m-cell m-us"><b className="m-ok">✓</b> {row[2]}</div>
            </div>
          ))}
          <div className="m-winner" aria-hidden="true" />
        </div>
        <div className="m-why">
          <strong>Why it matters at the airport</strong>
          <p>• Rideshare apps work well in the city — CDG and Orly can be confusing for first-time visitors from North America.</p>
          <p>• Surge pricing on Christmas Eve or New Year’s Eve can raise fares a lot.</p>
          <p>• Families with lots of luggage often have to split into several cars.</p>
          <p>• transportinparis = fixed price + pickup inside + free waiting if you’re delayed.</p>
        </div>
        <div className="m-callout">
          <strong>Flying into Beauvais (BVA)?</strong>
          <p>About 85 km from Paris — rideshare pickups there are rare and pricey. transportinparis is usually the simpler option.</p>
          <button className="m-textBtn" type="button" onClick={() => { setFilter("Beauvais"); go("m-routes"); }}>See Beauvais route →</button>
        </div>
        <button className="m-btn" type="button" onClick={() => go("m-quote")}>Book Fixed-price Now</button>
      </section>

      <section className="m-section m-videos" id="m-reviews" data-section="reviews">
        <h2>Real travelers. Real holiday arrivals.</h2>
        <p>Hear from families and couples from the US & Canada.</p>
        <div className="m-scroller" onScroll={(event) => {
          const left = event.currentTarget.scrollLeft;
          setDot(Math.round(left / 232));
        }}>
          {REVIEWS.map((review) => (
            <article className="m-videoCard" key={review.id}>
              {playing === review.id ? (
                <video className="m-poster" controls autoPlay playsInline src={review.video} />
              ) : (
                <button className="m-poster" type="button" aria-label={`Play review from ${review.name}`} onClick={() => setPlaying(review.id)}>
                  <video className="m-still" ref={showStill} src={`${review.video}#t=0.4`} muted playsInline preload="auto" tabIndex={-1} aria-hidden="true" />
                  {review.duration ? <span className="m-ccRow"><span className="m-cc">CC EN</span><span className="m-dur">{review.duration}</span></span> : null}
                  <img className="m-play" src="/icons/play.svg" alt="" width={48} height={48} />
                  <span className="m-quoteOverlay">“{review.quote}”</span>
                </button>
              )}
              <p className="m-stars">★★★★★</p>
              <strong>{review.name}</strong>
              <small>{review.trip}</small>
            </article>
          ))}
        </div>
        <div className="m-dots" aria-hidden="true">{[0, 1, 2].map((index) => <i key={index} className={dot === index ? "isOn" : ""} />)}</div>
        <button className="m-btn" type="button" onClick={() => go("m-quote")}>Book Now !</button>
      </section>

      <section className="m-section m-routes" id="m-routes" data-section="routes">
        <h2>Main routes from Paris</h2>
        <div className="m-filters" role="tablist">
          {FILTERS.map((item) => (
            <button key={item} type="button" className={filter === item ? "isOn" : ""} onClick={() => setFilter(item)}>{item}</button>
          ))}
        </div>
        <div className="m-routeList">
          {shownRoutes.map((route) => (
            <article className="m-route" key={route.id}>
              <div className="m-routeTop">
                <div className="m-routeThumb"><Picture src={route.thumb} alt={route.alt} /></div>
                <div className="m-routeCopy">
                  <h3>{"href" in route && route.href ? <a href={route.href}>{route.title}</a> : route.title}</h3>
                  <p className="m-routeMeta">{route.meta}</p>
                </div>
              </div>
              <p className="m-fares">Compact SUV {money(route.fares[0])} · Premium Van {money(route.fares[1])} · Big Van {money(route.fares[2])}</p>
              <ul>{route.bullets.map((bullet) => <li key={bullet}>• {bullet}</li>)}</ul>
              <button className="m-btn" type="button" onClick={() => bookRoute(route)}>Book this route</button>
            </article>
          ))}
        </div>
      </section>

      <QuoteForm
        ref={quoteRef}
        sectionId="m-quote"
        sourcePage="home"
        vehicleId={vehicleId}
        onVehicleId={setVehicleId}
        onChangeVehicle={() => go("m-fleet")}
      />

      <section className="m-section m-faq" id="m-faq" data-section="faq">
        <h2>FAQ</h2>
        {FAQ.map((item, index) => {
          const open = openFaq.includes(index);
          return (
            <button className="m-faqItem" type="button" key={item.q} aria-expanded={open} onClick={() => setOpenFaq((list) => open ? list.filter((value) => value !== index) : [...list, index])}>
              <span><i>{open ? "–" : "+"}</i>{item.q}</span>
              {open ? <p>{item.a}</p> : null}
            </button>
          );
        })}
      </section>

      <MobileFooter quote={<a className="m-btn" href="#m-quote" onClick={(event) => { event.preventDefault(); go("m-quote"); }}>Book Now</a>} />
    </div>
  );
}
