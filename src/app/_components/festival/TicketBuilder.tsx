"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "@/i18n/navigation";
import { formatPrice } from "@/lib/util/formatting";
import type { FestivalLocale } from "./copy";
import type { FestivalOffer } from "./data";
import { bookingLines, EMPTY_BOOKING, EXTRAS_ON_SALE, linesTotal, MAX_PEOPLE, PASSES, readBooking, writeBooking, type Booking } from "./booking";
import styles from "./festival.module.css";

const text = {
  en: {
    pass: "Which ticket?",
    passes: { weekend: "Whole weekend", evening: "One evening" },
    passDates: { weekend: "13–15 Aug", evening: "Friday or Saturday" },
    soon: "Soon",
    people: "How many are coming?",
    perPerson: "per person",
    tent: "Tent rental",
    limited: "Limited",
    bus: "Bus seats",
    topup: "Wallet top up",
    none: "Later",
    total: "Total",
    checkout: "Continue to payment",
    closed: "Ticket sale opens soon. Leave your email below and you hear first.",
    notify: "Tell me when",
    less: "Less",
    more: "More",
  },
  sl: {
    pass: "Kero karto?",
    passes: { weekend: "Cel vikend", evening: "En večer" },
    passDates: { weekend: "13.–15. avg.", evening: "petek al sobota" },
    soon: "Kmalo",
    people: "Kejk vas pride?",
    perPerson: "na glavo",
    // Slovene dual for two, plural from three.
    tent: "Najem šotora",
    limited: "Omejeno",
    bus: "Sedeži na buso",
    topup: "Polnitev denarnce",
    none: "Poznej",
    total: "Skop",
    checkout: "Naprej na plačilo",
    closed: "Prodaja kart se ofne kmalo. Posti email spodi pa zveš prvi.",
    notify: "Javi mi",
    less: "Mn",
    more: "Več",
  },
} as const;

const TentIcon = () => (
  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 6.5 4.5 25.5h23L16 6.5Z" />
    <path d="M16 6.5V4M12 25.5l4-8 4 8" />
  </svg>
);

const SeatIcon = () => (
  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11.5 7v12.5H23" strokeWidth="4.6" />
    <path d="M13 24v3.5M22 24v3.5M17 14h5" strokeWidth="2.4" />
  </svg>
);

function Units({ count, tone, children }: { count: number; tone: "tent" | "seat"; children: ReactNode }) {
  if (count < 1) return null;
  return (
    <div className={styles.units} data-tone={tone} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span key={i}>{children}</span>
      ))}
    </div>
  );
}

export function Stepper({
  value,
  min,
  max,
  onChange,
  label,
  less,
  more,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
  less: string;
  more: string;
}) {
  return (
    <span className={styles.stepper} role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`${less}: ${label}`}>
        −
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`${more}: ${label}`}>
        +
      </button>
    </span>
  );
}

// Scroll only the picker: a restored booking must not move the whole page.
function revealTopup(button: HTMLButtonElement) {
  const strip = button.parentElement;
  if (!strip || strip.scrollWidth <= strip.clientWidth) return;
  const left = button.offsetLeft - strip.scrollLeft;
  if (left < 5 || left + button.offsetWidth > strip.clientWidth - 5) {
    strip.scrollLeft = button.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2;
  }
}

export function TopupPicker({
  offers,
  value,
  label,
  none,
  onChange,
}: {
  offers: FestivalOffer[];
  value: Booking["topup"];
  label: string;
  none: string;
  onChange: (topup: Booking["topup"]) => void;
}) {
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const strip = row.current;
    const selected = strip?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!strip || !selected) return;

    revealTopup(selected);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => revealTopup(selected));
    observer.observe(strip);
    observer.observe(selected);
    return () => observer.disconnect();
  }, [value]);

  return (
    <div
      ref={row}
      className={styles.chips}
      role="group"
      aria-label={label}
      onFocus={event => {
        if (event.target instanceof HTMLButtonElement && event.target.matches(":focus-visible")) revealTopup(event.target);
      }}
    >
      <button type="button" className={styles.chip} aria-pressed={value === null} onClick={() => onChange(null)}>
        {none}
      </button>
      {offers.map(offer => (
        <button key={offer.key} type="button" className={styles.chip} aria-pressed={value === offer.key} onClick={() => onChange(offer.key)}>
          {offer.label}
          {offer.bonus > 0 ? <sup>+{offer.bonus}</sup> : null}
        </button>
      ))}
    </div>
  );
}

export default function TicketBuilder({
  locale,
  offers,
  salesOpen,
}: {
  locale: FestivalLocale;
  offers: FestivalOffer[];
  salesOpen: boolean;
}) {
  const t = text[locale];
  const router = useRouter();
  const [booking, setBooking] = useState<Booking>(EMPTY_BOOKING);

  // Restore a booking started earlier in this tab.
  useEffect(() => {
    const stored = readBooking();
    if (stored) setBooking(stored);
  }, []);

  const update = (patch: Partial<Booking>) =>
    setBooking(current => {
      const next = { ...current, ...patch };
      next.tents = Math.min(next.tents, next.people);
      next.bus = Math.min(next.bus, next.people);
      writeBooking(next);
      return next;
    });

  const lines = useMemo(() => bookingLines(offers, booking), [offers, booking]);
  const total = linesTotal(lines);
  const ticketLines = lines.filter(line => line.offer.kind === "ticket" || line.offer.kind === "day");
  const isDay = booking.pass !== "weekend";
  // Evenings are offered only when their product can be sold.
  const passes = PASSES.filter(pass => pass === "weekend" || offers.some(offer => offer.key === pass && (offer.sellable || !salesOpen)));
  const ticketTotal = linesTotal(ticketLines);
  const tent = offers.find(offer => offer.key === "tent");
  const bus = offers.find(offer => offer.key === "bus");
  const topups = offers.filter(offer => offer.kind === "topup" && (offer.sellable || !salesOpen));
  const extraAvailable = (offer?: FestivalOffer) => Boolean(offer && (offer.sellable || !salesOpen));

  return (
    <div className={styles.builder}>
      <span className={styles.stub} aria-hidden>
        Endemit festival · 13–15 · 08 · 2027 · Libeliče
      </span>
      {passes.length > 1 ? (
        <div className={styles.passes} role="radiogroup" aria-label={t.pass}>
          {passes.map(pass => (
            <button key={pass} type="button" role="radio" aria-checked={booking.pass === pass} className={styles.pass} onClick={() => update({ pass })}>
              <b>{t.passes[pass]}</b>
              <small>{t.passDates[pass]}</small>
            </button>
          ))}
        </div>
      ) : null}

      <div className={styles.row} style={{ alignItems: "flex-start" }}>
        <div>
          <span className={styles.rowLabel}>{t.people}</span>
          <div className={styles.people} aria-hidden>
            {Array.from({ length: booking.people }, (_, i) => (
              <img key={i} src={`/images/festival/2027/creature-${(i % 6) + 1}.webp`} width={200} height={266} alt="" />
            ))}
          </div>
          <p className={styles.combo}>
            {ticketLines.map((line, i) => (
              <span key={line.offer.key}>
                {i > 0 ? " + " : ""}
                {line.quantity}× <b>{line.offer.label}</b>
              </span>
            ))}
            {" · "}
            {formatPrice(ticketTotal / booking.people)} {t.perPerson}
          </p>
        </div>
        <Stepper value={booking.people} min={1} max={MAX_PEOPLE} onChange={people => update({ people })} label={t.people} less={t.less} more={t.more} />
      </div>

      {/* A tent is rented for the weekend; one evening does not come with one. */}
      {extraAvailable(tent) && tent && !isDay ? (
        <div className={styles.row} data-soon={!EXTRAS_ON_SALE || undefined}>
          <div>
            <span className={styles.rowLabel}>
              {t.tent}
              {EXTRAS_ON_SALE ? ` · ${formatPrice(tent.price)}` : null}
              <em className={styles.limited}>{EXTRAS_ON_SALE ? t.limited : t.soon}</em>
            </span>
            <span className={styles.rowNote}>{tent.note}</span>
            <Units count={booking.tents} tone="tent">
              <TentIcon />
            </Units>
          </div>
          {EXTRAS_ON_SALE ? <Stepper value={booking.tents} min={0} max={booking.people} onChange={tents => update({ tents })} label={t.tent} less={t.less} more={t.more} /> : null}
        </div>
      ) : null}

      {extraAvailable(bus) && bus && !isDay ? (
        <div className={styles.row} data-soon={!EXTRAS_ON_SALE || undefined}>
          <div>
            <span className={styles.rowLabel}>
              {t.bus}
              {EXTRAS_ON_SALE ? ` · ${formatPrice(bus.price)}` : null}
              <em className={styles.limited}>{EXTRAS_ON_SALE ? t.limited : t.soon}</em>
            </span>
            <span className={styles.rowNote}>{bus.note}</span>
            <Units count={booking.bus} tone="seat">
              <SeatIcon />
            </Units>
          </div>
          {EXTRAS_ON_SALE ? <Stepper value={booking.bus} min={0} max={booking.people} onChange={value => update({ bus: value })} label={t.bus} less={t.less} more={t.more} /> : null}
        </div>
      ) : null}

      {topups.length ? (
        <div className={styles.row} style={{ flexWrap: "wrap" }}>
          <div>
            <span className={styles.rowLabel}>{t.topup}</span>
          </div>
          <TopupPicker offers={topups} value={booking.topup} label={t.topup} none={t.none} onChange={topup => update({ topup })} />
        </div>
      ) : null}

      <div className={styles.total}>
        <span className={styles.rowLabel}>{t.total}</span>
        <span className={`${styles.totalSum} ${styles.boilSmall}`}>{formatPrice(total)}</span>
      </div>

      {salesOpen ? (
        <div className={styles.builderActions}>
          <button
            type="button"
            className={`${styles.tag} ${styles.tagSolid}`}
            onClick={() => {
              writeBooking(booking);
              router.push("/festival/checkout");
            }}
          >
            {t.checkout} →
          </button>
        </div>
      ) : (
        <>
          <p className={styles.notice}>{t.closed}</p>
          <div className={styles.builderActions}>
            <a className={styles.tag} href="#newsletter">
              {t.notify} ↓
            </a>
          </div>
        </>
      )}
    </div>
  );
}
