"use client";

import { useEffect, useRef, useState } from "react";
import { TRANSFER_LINKS, SMS } from "@/lib/route-pages";
import { lockPageScroll } from "@/lib/scroll-lock";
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
  const unlockRef = useRef<((skipRestore?: boolean) => void) | null>(null);
  const skipRestore = useRef(false);
  const homeHref = onHomeClick ? "#m-hero" : "/#m-hero";

  useEffect(() => {
    if (!menu) return;
    unlockRef.current = lockPageScroll();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenu(false);
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      const unlock = unlockRef.current;
      unlockRef.current = null;
      unlock?.(skipRestore.current);
      skipRestore.current = false;
    };
  }, [menu]);

  function closeMenu(navigate = false) {
    if (!menu) return;
    if (navigate) {
      skipRestore.current = true;
      unlockRef.current?.(true);
      unlockRef.current = null;
    }
    setMenu(false);
  }

  return (
    <header className="m-nav" data-section="nav">
      <a
        href={homeHref}
        aria-label="Transport in Paris"
        onClick={onHomeClick ? (event) => { closeMenu(true); onHomeClick(event, "m-hero"); } : undefined}
      >
        <MobileLogo />
      </a>
      <button className="m-iconBtn" type="button" aria-expanded={menu} aria-label={menu ? "Close menu" : "Menu"} onClick={() => setMenu((open) => !open)}>
        {menu ? (
          <svg className="m-closeIcon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        ) : (
          <img src="/icons/menu.svg" alt="" width={24} height={24} />
        )}
      </button>
      {menu ? (
        <>
          <button type="button" className="m-menuBackdrop" aria-label="Close menu" onClick={() => closeMenu(false)} />
          <nav className="m-menu" aria-label="Page">
            {HOME_LINKS.map((link) => (
              <a
                key={link.href}
                href={onHomeClick ? link.href.slice(1) : link.href}
                onClick={onHomeClick ? (event) => { closeMenu(true); onHomeClick(event, link.href.slice(2)); } : () => closeMenu(false)}
              >
                {link.label}
              </a>
            ))}
            <p className="m-menuLabel">Transfers & trips</p>
            {TRANSFER_LINKS.map((link) => (
              <a key={link.href} href={link.href} onClick={() => closeMenu(true)}>{link.label}</a>
            ))}
          </nav>
        </>
      ) : null}
    </header>
  );
}

function stickyBarOffset() {
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;height:calc(72px + env(safe-area-inset-bottom, 0px));";
  document.body.appendChild(probe);
  const height = probe.getBoundingClientRect().height || 72;
  probe.remove();
  return Math.ceil(height);
}

export function MobileStickyCta({ quoteId, heroId }: { quoteId: string; heroId: string }) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const root = anchorRef.current?.closest(".mobile-home");
    if (!root) return;
    const hero = document.getElementById(heroId);
    const quote = document.getElementById(quoteId);
    const footer = root.querySelector(".m-footer");
    const seen = { hero: hero !== null, quote: quote !== null, footer: false };
    const publish = () => setVisible(!seen.hero && !seen.quote && !seen.footer);
    const offset = stickyBarOffset();
    const observers: IntersectionObserver[] = [];

    function watch(element: Element | null, key: keyof typeof seen, rootMargin?: string) {
      if (!element) return;
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry) return;
        seen[key] = entry.isIntersecting;
        publish();
      }, { threshold: 0, rootMargin });
      observer.observe(element);
      observers.push(observer);
    }

    watch(hero, "hero");
    watch(quote, "quote");
    watch(footer, "footer", `0px 0px -${offset}px 0px`);
    return () => observers.forEach((observer) => observer.disconnect());
  }, [heroId, quoteId]);

  function scrollToQuote(event: React.MouseEvent<HTMLAnchorElement>) {
    const root = event.currentTarget.closest(".mobile-home");
    const quote = root?.querySelector<HTMLElement>(`#${quoteId}`);
    if (!quote) return;
    event.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    quote.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    const focusable = quote.querySelector<HTMLElement>("button, input, select, textarea");
    window.setTimeout(() => focusable?.focus({ preventScroll: true }), reduce ? 0 : 450);
  }

  return (
    <div ref={anchorRef} className="m-stickyBar" hidden={!visible} data-sticky-cta={visible ? "shown" : "hidden"} role="region" aria-label="Book a transfer">
      <a className="m-btn" href={`#${quoteId}`} onClick={scrollToQuote}>Get my fixed price</a>
      <a className="m-btn m-btnLight" href={SMS}><img src="/icons/sms.svg" alt="" width={20} height={20} />Text us</a>
    </div>
  );
}

export function MobileFooter({ quote }: { quote: React.ReactNode }) {
  return (
    <footer className="m-footer" data-section="footer">
      <MobileLogo dark />
      <h2>English support 7 days a week</h2>
      <p className="m-contactLine">Text/Call <a href="tel:+13322961375">+1 (332) 296-1375</a> · <a href="mailto:bonjour@transportinparis.com">bonjour@transportinparis.com</a></p>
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
      <p className="m-copy">© 2026 transportinparis.com · Terms · Cancellation · Privacy<br />Owned and operated by Travel Kif SAS | SIREN: 834 298 242</p>
    </footer>
  );
}
