"use client";

import styles from "@/components/home-styles.json";
import { DesktopLogo } from "@/components/site/Logo";
import { Picture } from "@/components/site/Picture";
import { MobileFooter, MobileNav, MobileStickyCta } from "@/components/site/MobileChrome";
import { BookingLink } from "@/components/route/BookingLink";
import { QuoteForm } from "@/components/quote/QuoteForm";
import { SMS, TRANSFER_LINKS, type RoutePage, type RouteFare } from "@/lib/route-pages";

function money(usd: number) {
  return `$${usd.toLocaleString("en-US")}`;
}

function PriceList({ fares }: { fares: RouteFare[] }) {
  return (
    <ul className="route-prices">
      {fares.map((fare) => (
        <li key={fare.vehicle}>
          <span>
            <strong>{fare.vehicle}</strong>
            <small>Up to {fare.pax} passengers · {fare.bags} bags</small>
          </span>
          <b>from {money(fare.usd)}</b>
        </li>
      ))}
    </ul>
  );
}

function Intro({ route, hash, anchor, showEyebrow }: { route: RoutePage; hash: string; anchor: string; showEyebrow: boolean }) {
  const book = { hash, anchor, pickup: route.pickup, dropoff: route.dropoff, service: route.service };
  return (
    <>
      {showEyebrow ? <p className="route-eyebrow">{route.eyebrow}</p> : null}
      <h1>{route.h1}</h1>
      <p className="route-lede">{route.lede}</p>
      <div className="route-cta">
        <BookingLink className="route-btn" {...book}>Book Now</BookingLink>
        <a className="route-btn route-btnLight" href={SMS}><img src="/icons/sms.svg" alt="" width={20} height={20} />Text us</a>
      </div>
      <p className="route-checks">{route.checks.map((item) => <span key={item}>✓ {item}</span>)}</p>
    </>
  );
}

function Sections({ route, fares, hash, anchor }: { route: RoutePage; fares: RouteFare[]; hash: string; anchor: string }) {
  const book = { hash, anchor, pickup: route.pickup, dropoff: route.dropoff, service: route.service };
  return (
    <>
      <section className="route-section route-split" aria-labelledby={`prices-${hash}`}>
        <div className="route-photo">
          <Picture src={route.image} alt={route.imageAlt} />
        </div>
        <div>
          <p className="route-kicker">Route</p>
          <h2 id={`prices-${hash}`}>{route.meta}</h2>
          <p className="route-path">{route.pickup} → {route.dropoff}</p>
          <PriceList fares={fares} />
          <ul className="route-bullets">{route.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
          <p className="route-note">{route.priceNote}</p>
          <BookingLink className="route-btn" {...book}>Book this route</BookingLink>
        </div>
      </section>

      <section className="route-section" aria-labelledby={`benefits-${hash}`}>
        <h2 id={`benefits-${hash}`}>Why travelers book this ride</h2>
        <ul className="route-benefits">
          {route.benefits.map((benefit) => (
            <li key={benefit.title}><h3>{benefit.title}</h3><p>{benefit.body}</p></li>
          ))}
        </ul>
      </section>

      <section className="route-section" aria-labelledby={`steps-${hash}`}>
        <h2 id={`steps-${hash}`}>How it works</h2>
        <ol className="route-steps">
          {route.steps.map((step, index) => (
            <li key={step.title}><h3>{index + 1}. {step.title}</h3><p>{step.body}</p></li>
          ))}
        </ol>
      </section>

      <section className="route-section route-book" aria-labelledby={`book-${hash}`}>
        <h2 id={`book-${hash}`}>Book this ride</h2>
        <p>Same fixed-price form as the homepage. Your pickup and drop-off are already filled in above, and you can change them before you book.</p>
        <BookingLink className="route-btn" {...book}>Book Now</BookingLink>
      </section>

      <section className="route-section" aria-labelledby={`faq-${hash}`}>
        <h2 id={`faq-${hash}`}>FAQ</h2>
        {route.faqs.map((item) => (
          <details key={item.q} className="route-faq">
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </section>
    </>
  );
}

export function RouteLanding({ route }: { route: RoutePage }) {
  const book = { pickup: route.pickup, dropoff: route.dropoff, service: route.service };
  return (
    <>
      <div className="desktop-home">
        <div className={`${styles.page} route-page`}>
          <header className={styles.nav}>
            <a href="/#top" aria-label="Transport in Paris"><DesktopLogo /></a>
            <nav className={styles.navLinks} aria-label="Page">
              <a href="/#services">Services</a>
              <a href="/#fleet">Fleet</a>
              <a href="/#routes">Routes</a>
              <a href="/#reviews">Reviews</a>
              <a href="/#faq">FAQ</a>
            </nav>
            <BookingLink className={styles.btn} hash="quote" anchor="book-desktop" {...book}>Get my quote</BookingLink>
          </header>
          <section className={`${styles.hero} route-hero`}>
            <Picture src="/images/hero.jpg" alt="" className={styles.heroPhoto} priority />
            <div className={styles.heroShade} />
            <div className={`${styles.heroCopy} route-heroCopy`}>
              <div className={styles.pill}>{route.eyebrow}</div>
              <div className={styles.badge}><span>NEW v3</span>Free Printemps VIP Shopping Pass for every passenger</div>
              <Intro route={route} hash="quote" anchor="book-desktop" showEyebrow={false} />
            </div>
            <div className="mobile-home quote-embed">
              <QuoteForm sectionId="book-desktop" sourcePage={route.slug} preset={book} />
            </div>
          </section>
          <Sections route={route} fares={route.desktopFares} hash="quote" anchor="book-desktop" />
          <footer className={styles.footer}>
            <DesktopLogo dark />
            <div className={styles.footerTop}>
              <div>
                <h2>English support 7 days a week</h2>
                <p>Text/Call +1 (332) 296-1375 · bonjour@transportinparis.com</p>
              </div>
              <div className={styles.ctaRow}>
                <a className={styles.btn} href={SMS}><img className={styles.smsIcon} src="/icons/sms.svg" alt="" width={20} height={20} />Text us</a>
                <BookingLink className={styles.btn} hash="quote" anchor="book-desktop" {...book}>Get my quote</BookingLink>
              </div>
            </div>
            <div className={styles.payRow}>
              <span>Secure payment</span>
              <img src="/pay/visa.svg" alt="Visa" width={48} height={30} />
              <img src="/pay/mastercard.svg" alt="Mastercard" width={48} height={30} />
              <img src="/pay/amex.svg" alt="American Express" width={48} height={30} />
              <img src="/pay/stripe.svg" alt="Stripe" width={48} height={30} />
              <img src="/pay/apple-pay.svg" alt="Apple Pay" width={48} height={30} />
              <img src="/pay/google-pay.svg" alt="Google Pay" width={48} height={30} />
            </div>
            <div className={styles.routesLine}>
              <strong>Transfers & trips:</strong>
              {TRANSFER_LINKS.map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}
            </div>
            <p className={styles.copy}>© 2026 transportinparis.com · Based in Paris · Owned and operated by Travel Kif SAS | SIREN: 834 298 242 | EU VAT Number: FR52834298242</p>
          </footer>
        </div>
      </div>
      <div className="mobile-home">
        <MobileNav />
        <section className="m-hero route-mhero" id="route-hero">
          <div className="m-heroMedia" aria-hidden="true">
            <div className="m-heroWash" />
            <Picture src="/images/hero.jpg" alt="" priority />
            <div className="m-heroTint" />
          </div>
          <p className="m-greenPill">Free Printemps VIP Shopping Pass</p>
          <Intro route={route} hash="m-quote" anchor="book" showEyebrow />
          <QuoteForm sectionId="book" sourcePage={route.slug} preset={book} />
        </section>
        <Sections route={route} fares={route.mobileFares} hash="m-quote" anchor="book" />
        <MobileFooter quote={<BookingLink className="m-btn" hash="m-quote" anchor="book" {...book}>Book Now</BookingLink>} />
        <MobileStickyCta quoteId="book" heroId="route-hero" />
      </div>
    </>
  );
}
