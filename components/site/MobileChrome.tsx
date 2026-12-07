"use client";

import { useState } from "react";
import { TRANSFER_LINKS, SMS } from "@/lib/route-pages";
import { MobileLogo } from "@/components/site/Logo";

const HOME_LINKS = [
  { href: "/#m-services", label: "Services" },
  { href: "/#m-fleet", label: "Fleet" },
  { href: "/#m-routes", label: "Routes" },
  { href: "/#m-reviews", label: "Reviews" },
  { href: "/#m-faq", label: "FAQ" },
  { href: "/#m-quote", label: "Get my quote" },
];

export function MobileNav({
  onHomeClick,
}: {
  onHomeClick?: (event: React.MouseEvent<HTMLAnchorElement>, id: string) => void;
}) {
  const [menu, setMenu] = useState(false);
  const homeHref = onHomeClick ? "#m-hero" : "/#m-hero";

  return (
    <header className="m-nav" data-section="nav">
      <a
        href={homeHref}
        aria-label="Transport in Paris"
        onClick={onHomeClick ? (event) => onHomeClick(event, "m-hero") : undefined}
      >
        <MobileLogo />
      </a>
      <button className="m-iconBtn" type="button" aria-expanded={menu} aria-label="Menu" onClick={() => setMenu((open) => !open)}>
        <img src="/icons/menu.svg" alt="" width={24} height={24} />
      </button>
      {menu ? (
        <nav className="m-menu" aria-label="Page">
          {HOME_LINKS.map((link) => (
            <a
              key={link.href}
              href={onHomeClick ? link.href.slice(1) : link.href}
              onClick={onHomeClick ? (event) => { setMenu(false); onHomeClick(event, link.href.slice(2)); } : () => setMenu(false)}
            >
              {link.label}
            </a>
          ))}
          <p className="m-menuLabel">Transfers & trips</p>
          {TRANSFER_LINKS.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setMenu(false)}>{link.label}</a>
          ))}
        </nav>
      ) : null}
    </header>
  );
}

export function MobileFooter({ quote }: { quote: React.ReactNode }) {
  return (
    <footer className="m-footer" data-section="footer">
      <MobileLogo dark />
      <h2>English support 7 days a week</h2>
      <p>Text/Call +1 (332) 296-1375 · bonjour@transportinparis.com</p>
      <a className="m-btn" href={SMS}><img src="/icons/sms.svg" alt="" width={20} height={20} />Text us</a>
      {quote}
      <p className="m-secure">🔒 Secure payment</p>
      <div className="m-pays">
        <img src="/pay/visa.svg" alt="Visa" width={48} height={30} />
        <img src="/pay/mastercard.svg" alt="Mastercard" width={48} height={30} />
        <img src="/pay/amex.svg" alt="American Express" width={48} height={30} />
        <img src="/pay/stripe.svg" alt="Stripe" width={48} height={30} />
        <img src="/pay/apple-pay.svg" alt="Apple Pay" width={48} height={30} />
        <img src="/pay/google-pay.svg" alt="Google Pay" width={48} height={30} />
      </div>
      <hr />
      <p className="m-routesLabel">Transfers & trips</p>
      <p className="m-routeLine">
        {TRANSFER_LINKS.map((link, index) => (
          <span key={link.href}>{index > 0 ? " · " : ""}<a href={link.href}>{link.label}</a></span>
        ))}
      </p>
      <p className="m-routesLabel">Routes</p>
      <p className="m-routeLine">CDG airport transfer · Orly transfer · Beauvais transfer · Disneyland Paris · Versailles trip · Normandy day trip</p>
      <p className="m-copy">© 2026 transportinparis.com · Terms · Cancellation · Privacy<br />Owned and operated by Travel Kif SAS | SIREN: 834 298 242</p>
    </footer>
  );
}
