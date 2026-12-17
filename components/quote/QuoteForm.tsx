"use client";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { createFunnelTracker, pushBeginCheckout, pushEvent, pushQuoteEvent, quoteCommercePayload, trackingFields } from "@/lib/attribution";
import { priceQuote, QUOTE_REPLY_HOURS, suitableVehicle, validateQuote, VEHICLES, type QuoteInput } from "@/lib/quote";
import { lockPageScroll } from "@/lib/scroll-lock";

const SMS = `sms:+13322961375?body=${encodeURIComponent("Hi, I'd like a private airport transfer in Paris.")}`;

const PLACES = [
  "CDG · Paris Charles de Gaulle Airport", "ORY · Paris Orly Airport", "BVA · Paris Beauvais Airport", "Gare du Nord, Paris",
  "Le Marais hotel, Paris", "Louvre, Paris center", "Eiffel Tower, Paris", "Notre-Dame, Paris", "Arc de Triomphe, Paris",
  "Sacré-Cœur, Montmartre, Paris", "Musée d'Orsay, Paris", "Champs-Élysées, Paris", "Latin Quarter, Paris",
  "Sainte-Chapelle, Paris", "Luxembourg Gardens, Paris", "Opéra Garnier, Paris", "Disneyland Paris", "Palace of Versailles", "Champagne, Reims",
];

const TIMES = (() => {
  const out: string[] = [];
  for (let hour = 0; hour < 24; hour += 1) {
    const suffix = hour < 12 ? "AM" : "PM";
    const display = hour % 12 === 0 ? 12 : hour % 12;
    out.push(`${display}:00 ${suffix}`);
  }
  return out;
})();

type Trip = {
  service: string; tripType: string; pickup: string; dropoff: string; date: string; time: string;
  returnDate: string; returnTime: string; passengers: number; luggage: number; vehicleId: string;
  flight: string; notes: string;
};
type Contact = { name: string; email: string; mobile: string; contactPref: string };

const FILLER: Contact = { name: "Alex Traveler", email: "alex@example.com", mobile: "2125550100", contactPref: "text" };

export type QuotePatch = { service?: string; pickup?: string; dropoff?: string };
export type QuoteFormHandle = { patch: (patch: QuotePatch, options?: { step?: number }) => void };
export type QuotePreset = { pickup?: string; dropoff?: string; service?: string };

function money(usd: number) {
  return `$${usd.toLocaleString("en-US")}`;
}

function peak(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return false;
  const month = Number(match[1]);
  const day = Number(match[2]);
  return (month === 12 && day >= 24 && day <= 26) || (month === 12 && day === 31) || (month === 1 && day === 1);
}

function parisToday() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  return new Date(year, month - 1, day);
}

function formatPhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  const head = digits.slice(0, 10);
  const extra = digits.slice(10, 14);
  const body = head.length < 4 ? head : head.length < 7 ? `(${head.slice(0, 3)}) ${head.slice(3)}` : `(${head.slice(0, 3)}) ${head.slice(3, 6)}-${head.slice(6)}`;
  return extra ? `${body}${extra}` : body;
}

function toInput(trip: Trip, contact: Contact): QuoteInput {
  return { ...trip, ...contact, smsOptIn: false };
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseMdy(value: string): Date | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

function formatMdy(date: Date): string {
  return `${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getDate()).padStart(2, "0")}/${date.getFullYear()}`;
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function DateField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => new Date());
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const unlock = lockPageScroll();
    function onPointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      unlock();
    };
  }, [open]);

  function show() {
    const selected = parseMdy(value) ?? new Date();
    setView(new Date(selected.getFullYear(), selected.getMonth(), 1));
    setOpen(true);
  }

  const year = view.getFullYear();
  const month = view.getMonth();
  const selected = parseMdy(value);
  const today = parisToday();
  const lead = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const atCurrentMonth = year < today.getFullYear() || (year === today.getFullYear() && month <= today.getMonth());

  return (
    <div className={open ? "m-date isOpen" : "m-date"} ref={rootRef}>
      <input
        id={id}
        className="m-input"
        readOnly
        inputMode="none"
        placeholder="MM/DD/YYYY"
        value={value}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? `${id}-cal` : undefined}
        onClick={() => {
          if (open) setOpen(false);
          else show();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") {
            event.preventDefault();
            show();
          }
        }}
      />
      <span className="m-calIcon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
      {open ? (
        <>
          <button type="button" className="m-calBackdrop" aria-label="Close calendar" onClick={() => setOpen(false)} />
          <div className="m-cal" id={`${id}-cal`} role="dialog" aria-modal="true" aria-label={`${label} calendar`}>
            <div className="m-calHead">
              <button type="button" aria-label="Previous month" disabled={atCurrentMonth} onClick={() => setView(new Date(year, month - 1, 1))}>‹</button>
              <strong>{MONTHS[month]} {year}</strong>
              <button type="button" aria-label="Next month" onClick={() => setView(new Date(year, month + 1, 1))}>›</button>
              <button type="button" className="m-calClose" aria-label="Close calendar" onClick={() => setOpen(false)}>✕</button>
            </div>
            <div className="m-calWeek" aria-hidden="true">{WEEKDAYS.map((day) => <span key={day}>{day}</span>)}</div>
            <div className="m-calGrid">
              {Array.from({ length: lead + count }, (_, index) => {
                const day = index < lead ? null : index - lead + 1;
                if (day == null) return <span key={`pad-${index}`} />;
                const date = new Date(year, month, day);
                const isOn = selected ? sameDay(selected, date) : false;
                const isPast = date < today;
                const isPeak = peak(formatMdy(date));
                return (
                  <button
                    key={day}
                    type="button"
                    className={[isOn ? "isOn" : "", sameDay(today, date) ? "isToday" : "", isPeak ? "isPeak" : ""].filter(Boolean).join(" ")}
                    disabled={isPast}
                    aria-label={`${MONTHS[month]} ${day}, ${year}${isPeak ? ", high demand" : ""}`}
                    aria-pressed={isOn}
                    onClick={() => {
                      if (isPast) return;
                      onChange(formatMdy(date));
                      setOpen(false);
                    }}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <p className="m-calLegend"><i /> High demand · Christmas & New Year</p>
          </div>
        </>
      ) : null}
    </div>
  );
}

type Props = {
  sectionId: string;
  sourcePage: string;
  preset?: QuotePreset;
  vehicleId?: string;
  onVehicleId?: (id: string) => void;
  onChangeVehicle?: () => void;
};

export const QuoteForm = forwardRef<QuoteFormHandle, Props>(function QuoteForm({ sectionId, sourcePage, preset, vehicleId: vehicleIdProp, onVehicleId, onChangeVehicle }, ref) {
  const [ownVehicleId, setOwnVehicleId] = useState("compact-suv");
  const vehicleId = vehicleIdProp ?? ownVehicleId;
  const funnelRef = useRef<ReturnType<typeof createFunnelTracker> | null>(null);
  if (!funnelRef.current) funnelRef.current = createFunnelTracker(sourcePage);
  const manualVehicleId = useRef<string | null>(null);
  const echoedVehicleId = useRef<string | null>(null);
  const [step, setStep] = useState(1);
  const [notesOpen, setNotesOpen] = useState(false);
  const [suggest, setSuggest] = useState<"pickup" | "dropoff" | "">("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [quoteId, setQuoteId] = useState("");
  const [busy, setBusy] = useState(false);
  const [trip, setTrip] = useState<Trip>({
    service: preset?.service || "airport", tripType: "oneway", pickup: preset?.pickup || "", dropoff: preset?.dropoff || "", date: "", time: "",
    returnDate: "", returnTime: "", passengers: 1, luggage: 1, vehicleId: "compact-suv",
    flight: "", notes: "",
  });
  const [contact, setContact] = useState<Contact>({ name: "", email: "", mobile: "", contactPref: "text" });

  useImperativeHandle(ref, () => ({
    patch(patch, options) {
      setTrip((prev) => ({ ...prev, ...patch }));
      setError("");
      setNotice("");
      if (options?.step) setStep(options.step);
    },
  }));

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pickup = (params.get("pickup") || "").slice(0, 160);
    const dropoff = (params.get("dropoff") || "").slice(0, 160);
    const service = params.get("service") || "";
    if (!pickup && !dropoff && service !== "airport" && service !== "private" && service !== "hourly") return;
    setTrip((prev) => ({
      ...prev,
      ...(pickup ? { pickup } : {}),
      ...(dropoff ? { dropoff } : {}),
      ...(service === "airport" || service === "private" || service === "hourly" ? { service } : {}),
    }));
  }, []);

  const current = useMemo(() => ({ ...trip, vehicleId }), [trip, vehicleId]);
  const vehicle = VEHICLES.find((item) => item.id === vehicleId) ?? VEHICLES[0];
  const price = useMemo(() => priceQuote(current), [current]);
  const dateId = sectionId === "m-quote" ? "m-date" : `${sectionId}-date`;
  const returnDateId = sectionId === "m-quote" ? "m-return-date" : `${sectionId}-return-date`;

  function touch() {
    funnelRef.current?.once("form_start");
  }

  function patchTrip(patch: Partial<Trip>) {
    touch();
    setTrip((prev) => ({ ...prev, ...patch }));
    setError("");
    setNotice("");
  }

  function bump(field: "passengers" | "luggage", delta: number, min: number, max: number) {
    touch();
    setTrip((prev) => ({ ...prev, [field]: Math.min(max, Math.max(min, prev[field] + delta)) }));
    setError("");
    setNotice("");
  }

  function chooseVehicle(id: string) {
    touch();
    manualVehicleId.current = id;
    setOwnVehicleId(id);
    onVehicleId?.(id);
  }

  useEffect(() => {
    if (!vehicleIdProp) return;
    if (echoedVehicleId.current === vehicleIdProp) {
      echoedVehicleId.current = null;
      return;
    }
    manualVehicleId.current = vehicleIdProp;
  }, [vehicleIdProp]);

  useEffect(() => {
    const next = suitableVehicle(current.passengers, current.luggage, manualVehicleId.current ?? undefined);
    if (next.id === vehicleId) return;
    echoedVehicleId.current = next.id;
    setOwnVehicleId(next.id);
    onVehicleId?.(next.id);
  }, [current.passengers, current.luggage, onVehicleId, vehicleId, vehicleIdProp]);

  function stepOneError() {
    const result = validateQuote(toInput({ ...current, passengers: 1, luggage: 0 }, FILLER));
    return result.ok ? "" : result.message;
  }

  function stepTwoError() {
    const result = validateQuote(toInput(current, FILLER));
    if (result.ok) return "";
    if (/full name|email|Did you mean|digits|contact you/i.test(result.message)) return "";
    return result.message;
  }

  async function submit(intent: "pay" | "quote") {
    const input = toInput(current, contact);
    const validated = validateQuote(input);
    if (!validated.ok) {
      setError(validated.message);
      setNotice("");
      return;
    }
    setBusy(true);
    setError("");
    let leaving = false;
    try {
      pushQuoteEvent("quote_submit", sourcePage);
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, ...trackingFields(window.location.search, sourcePage), intent }),
      });
      const data = await response.json();
      const quoteId = data && typeof data.quoteId === "string" ? data.quoteId : "";
      const saved = response.ok && data?.ok === true && data?.saved === true && quoteId.length > 0;
      const checkoutUrl = data && typeof data.url === "string" && data.url.startsWith("https://checkout.stripe.com/") ? data.url : "";
      const value = price.status === "quoted" && typeof price.usd === "number" ? price.usd : null;
      const commerce = quoteCommercePayload({ transactionId: quoteId, sourcePage, search: window.location.search, value });
      if (saved) pushEvent("generate_lead", commerce);
      if (intent === "pay" && checkoutUrl) {
        leaving = true;
        if (quoteId) pushBeginCheckout(commerce, checkoutUrl);
        else window.location.assign(checkoutUrl);
        return;
      }
      setQuoteId(quoteId);
      setNotice(data && data.message ? data.message : "The quote could not be saved.");
    } catch {
      setNotice("The quote could not be saved.");
    } finally {
      if (!leaving) setBusy(false);
    }
  }

  const ideas = PLACES.filter((place) => place.toLowerCase().includes((suggest === "pickup" ? current.pickup : current.dropoff).trim().toLowerCase())).slice(0, 4);
  const priced = price.status === "quoted" && price.usd != null;
  const payLabel = priced ? `Pay ${money(price.usd)} securely` : "Request a quote";
  const quoteNote = `We'll reply within ${QUOTE_REPLY_HOURS} hours with your fixed price. No card needed.`;

  return (
    <section className="m-section m-quote" id={sectionId} data-section="quote" data-source-page={sourcePage}>
      <h2>Get my fixed-price quote</h2>
      <p className="m-sub">3 quick steps. See your fixed price after step 1.</p>
      <form className="m-card" onSubmit={(event) => { event.preventDefault(); if (step === 1) { const message = stepOneError(); if (message) setError(message); else { setError(""); funnelRef.current?.once("form_start"); funnelRef.current?.once("step1_complete"); setStep(2); } } else if (step === 2) { const message = stepTwoError(); if (message) setError(message); else { setError(""); funnelRef.current?.once("form_start"); funnelRef.current?.once("step2_complete"); setStep(3); } } else void submit(priced ? "pay" : "quote"); }}>
        <div className="m-progress" aria-hidden="true">{[1, 2, 3].map((index) => <i key={index} className={step >= index ? "isOn" : ""} />)}</div>
        <div className="m-steps">
          <span className={step === 1 ? "isOn" : ""}>{step > 1 ? "✓ Trip" : "1 Trip"}</span>
          <span className={step === 2 ? "isOn" : ""}>{step > 2 ? "✓ Details" : "2 Details"}</span>
          <span className={step === 3 ? "isOn" : ""}>3 Contact</span>
        </div>

        {step === 1 ? (
          <>
            <h3>Plan your ride</h3>
            <label className="m-field"><span>Service type</span>
              <div className="m-choice">
                {[["airport", "Airport"], ["private", "Private trip"]].map(([id, label]) => (
                  <button key={id} type="button" className={current.service === id ? "isOn" : ""} onClick={() => patchTrip({ service: id })}>{label}</button>
                ))}
              </div>
            </label>
            <div className="m-field"><span className="m-label">Trip</span>
              <div className="m-choice">
                <button type="button" className={current.tripType === "oneway" ? "isOn" : ""} onClick={() => patchTrip({ tripType: "oneway" })}>One Way</button>
                <button type="button" className={current.tripType === "return" ? "isOn" : ""} onClick={() => patchTrip({ tripType: "return" })}>Return</button>
              </div>
            </div>
            <label className="m-field"><span>Pickup *</span>
              <input className="m-input" name="pickup" value={current.pickup} placeholder="Airport, port or address" autoComplete="off" onFocus={() => setSuggest("pickup")} onChange={(event) => { patchTrip({ pickup: event.target.value }); setSuggest("pickup"); }} />
            </label>
            {suggest === "pickup" && ideas.length ? (
              <div className="m-suggest"><p>SUGGESTED</p>{ideas.map((place) => <button key={place} type="button" onClick={() => { patchTrip({ pickup: place }); setSuggest(""); }}>{place}<small>Suggested stop</small></button>)}</div>
            ) : null}
            <label className="m-field"><span>Drop-off *</span>
              <input className="m-input" name="dropoff" value={current.dropoff} placeholder="Airport, port or address" autoComplete="off" onFocus={() => setSuggest("dropoff")} onChange={(event) => { patchTrip({ dropoff: event.target.value }); setSuggest("dropoff"); }} />
            </label>
            {suggest === "dropoff" && ideas.length ? (
              <div className="m-suggest"><p>SUGGESTED</p>{ideas.map((place) => <button key={place} type="button" onClick={() => { patchTrip({ dropoff: place }); setSuggest(""); }}>{place}<small>Suggested stop</small></button>)}</div>
            ) : null}
            <div className="m-split">
              <div className="m-field m-grow">
                <label className="m-label" htmlFor={dateId}>Date *</label>
                <DateField id={dateId} label="Date" value={current.date} onChange={(date) => patchTrip({ date })} />
              </div>
              <label className="m-field m-grow"><span>Time *</span>
                <select className="m-input" value={current.time} onChange={(event) => patchTrip({ time: event.target.value })}>
                  <option value="">hh:mm AM/PM</option>
                  {TIMES.map((time) => <option key={time} value={time}>{time}</option>)}
                </select>
              </label>
            </div>
            {current.tripType === "return" ? (
              <div className="m-split">
                <div className="m-field m-grow">
                  <label className="m-label" htmlFor={returnDateId}>Return date *</label>
                  <DateField id={returnDateId} label="Return date" value={current.returnDate} onChange={(date) => patchTrip({ returnDate: date })} />
                </div>
                <label className="m-field m-grow"><span>Return time *</span>
                  <select className="m-input" value={current.returnTime} onChange={(event) => patchTrip({ returnTime: event.target.value })}>
                    <option value="">hh:mm AM/PM</option>
                    {TIMES.map((time) => <option key={time} value={time}>{time}</option>)}
                  </select>
                </label>
              </div>
            ) : null}
            {peak(current.date) ? <p className="m-demand">High demand</p> : null}
            <p className="m-help">All times are Paris local time.</p>
            {error ? <p className="m-error" role="alert">{error}</p> : null}
            <button className="m-btn" type="submit">See my price</button>
            <p className="m-chat">Questions? <a href={SMS}>Chat with us</a></p>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div className="m-priceBox" data-price-status={price.status} data-vehicle-id={vehicle.id}>
              <header><span>{priced ? "Your fixed price" : "No card needed"}</span><strong>{priced ? money(price.usd) : `${QUOTE_REPLY_HOURS} hours`}</strong></header>
              <p>{current.pickup || "Pickup"} → {current.dropoff || "Drop-off"} · {current.date} · {current.time}</p>
              {priced ? <p>All-inclusive: tolls, waiting time, luggage. No surge.</p> : <p className="m-quoteNote">This stop isn't on our fixed-price list. Continue to request a quote. {quoteNote}</p>}
            </div>
            <h3>Passengers & luggage</h3>
            <div className="m-split">
              <div className="m-field m-grow"><span>Passengers *</span>
                <div className="m-stepper">
                  <button type="button" aria-label="Fewer passengers" onClick={() => bump("passengers", -1, 1, 16)}>–</button>
                  <b>{current.passengers}</b>
                  <button type="button" aria-label="More passengers" onClick={() => bump("passengers", 1, 1, 16)}>+</button>
                </div>
              </div>
              <div className="m-field m-grow"><span>Luggage pieces</span>
                <div className="m-stepper">
                  <button type="button" aria-label="Less luggage" onClick={() => bump("luggage", -1, 0, 16)}>–</button>
                  <b>{current.luggage}</b>
                  <button type="button" aria-label="More luggage" onClick={() => bump("luggage", 1, 0, 16)}>+</button>
                </div>
              </div>
            </div>
            <p className="m-help">One Printemps VIP Shopping Pass per passenger</p>
            <div className="m-field"><span>Vehicle <em className="m-tag">AUTO</em></span>
              <div className="m-auto">
                <strong>{vehicle.name}</strong>
                {onChangeVehicle ? <button className="m-textBtn" type="button" onClick={onChangeVehicle}>Change</button> : (
                  <select className="m-input" aria-label="Vehicle" value={vehicleId} onChange={(event) => chooseVehicle(event.target.value)}>
                    {VEHICLES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                )}
                <small>Matched to {current.passengers} pax · {current.luggage} luggage pieces</small>
              </div>
            </div>
            {current.service === "airport" ? (
              <label className="m-field"><span>Flight number <em className="m-tag">AIRPORT ONLY</em></span>
                <input className="m-input" placeholder="e.g. AF 011" value={current.flight} onChange={(event) => patchTrip({ flight: event.target.value })} />
                <small className="m-help">Optional. We track your flight and can fill date & time from it.</small>
              </label>
            ) : null}
            <button className="m-textBtn" type="button" onClick={() => setNotesOpen((open) => !open)}>{notesOpen ? "Hide notes" : "Add notes"}</button>
            {notesOpen ? <textarea placeholder="Child seat ages, extra stops…" value={current.notes} onChange={(event) => patchTrip({ notes: event.target.value })} /> : null}
            <div className="m-pass"><span aria-hidden="true">🎁</span><span><strong>{current.passengers} Printemps VIP {current.passengers === 1 ? "pass" : "passes"} included</strong><br />1 per passenger · updates with the Passengers count</span></div>
            {error ? <p className="m-error" role="alert">{error}</p> : null}
            <button className="m-btn" type="submit">Continue</button>
            <button className="m-textBtn" type="button" onClick={() => { setError(""); setStep(1); }}>Back</button>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <div className="m-summary">
              <header><strong>Your trip</strong><button type="button" onClick={() => { setError(""); setStep(1); }}>Edit</button></header>
              <div><span>Route</span><span>{current.pickup} → {current.dropoff}</span></div>
              <div><span>Date</span><span>{current.date} · {current.time}</span></div>
              <div><span>Vehicle</span><span>{vehicle.name}</span></div>
              <div><span>Fixed price</span><strong>{priced ? money(price.usd) : "Quote request"}</strong></div>
              <p>🎁 {current.passengers} Printemps VIP {current.passengers === 1 ? "pass" : "passes"} included</p>
            </div>
            <h3>Your contact details</h3>
            <label className="m-field"><span>Full name *</span>
              <input className="m-input" name="name" autoComplete="name" placeholder="Jane Doe" value={contact.name} onChange={(event) => { touch(); setContact({ ...contact, name: event.target.value }); }} />
            </label>
            <label className="m-field"><span>Email *</span>
              <input className="m-input" type="email" name="email" autoComplete="email" placeholder="jane.doe@gmail.com" value={contact.email} onBlur={() => { const result = validateQuote(toInput(current, { ...FILLER, email: contact.email, name: contact.name || FILLER.name })); if (!result.ok && /email|Did you mean/i.test(result.message)) setError(result.message); }} onChange={(event) => { touch(); setContact({ ...contact, email: event.target.value }); setError(""); }} />
            </label>
            <label className="m-field"><span>Mobile number *</span>
              <span className="m-phone"><span className="m-ccode">🇺🇸 +1</span>
                <input className="m-input" type="tel" name="tel" autoComplete="tel" inputMode="tel" placeholder="(212) 555-0147" value={contact.mobile} onBlur={() => { const result = validateQuote(toInput(current, { ...contact, name: contact.name || FILLER.name, email: contact.email || FILLER.email })); if (!result.ok && /digits/i.test(result.message)) setError(result.message); }} onChange={(event) => { touch(); setContact({ ...contact, mobile: formatPhone(event.target.value) }); setError(""); }} />
              </span>
              <small className="m-help">Auto-formatted for +1</small>
            </label>
            <div className="m-field"><span>How should we contact you?</span>
              <div className="m-seg">
                {[["text", "Text"], ["email", "Email"], ["whatsapp", "WhatsApp"]].map(([id, label]) => (
                  <button key={id} type="button" className={contact.contactPref === id ? "isOn" : ""} onClick={() => setContact({ ...contact, contactPref: id })}>{label}</button>
                ))}
              </div>
            </div>
            {error ? <p className="m-error" role="alert">{error}</p> : null}
            {notice ? <p className="m-okMsg" data-quote-id={quoteId}>{notice}{quoteId ? ` Quote ${quoteId}.` : ""}</p> : null}
            {priced ? null : <p className="m-quoteNote">{quoteNote} Questions? <a href={SMS}>Text us</a></p>}
            <div className="m-payActions">
              <button className="m-btn" type="submit" disabled={busy}>{busy ? "Saving…" : payLabel}</button>
              {priced ? <button className="m-btn m-btnGhost" type="button" disabled={busy} onClick={() => void submit("quote")}>Request a quote</button> : null}
            </div>
            {priced ? <p className="m-quoteNote">{quoteNote} Questions? <a href={SMS}>Text us</a></p> : null}
            <p className="m-trust">Free cancellation up to 24h · No surge · Stripe</p>
            <p className="m-chat">Questions? <a href={SMS}>Chat with us</a></p>
            <button className="m-textBtn" type="button" onClick={() => { setError(""); setStep(2); }}>Back</button>
          </>
        ) : null}
      </form>
    </section>
  );
});
