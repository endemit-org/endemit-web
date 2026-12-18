"use client";

import { useEffect, useState } from "react";
import type { FestivalLocale } from "./copy";
import styles from "./festival.module.css";

const text = {
  en: {
    label: "Gates open in",
    open: "The gates are open",
    days: (n: number) => (n === 1 ? "day" : "days"),
  },
  sl: {
    label: "Do festivala še",
    open: "Festival že laufa",
    days: (n: number) => {
      const rest = n % 100;
      if (rest === 1) return "dan";
      if (rest === 2) return "dneva";
      if (rest === 3 || rest === 4) return "dnevi";
      return "dni";
    },
  },
} as const;

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Days, hours, minutes and seconds until the festival starts. The numbers
 * appear after mount (the server cannot know the visitor's "now"), in cells
 * of fixed width, so nothing shifts when they do.
 */
export default function FestivalCountdown({ startsAt, locale, dateLine }: { startsAt: string; locale: FestivalLocale; dateLine: string }) {
  const t = text[locale];
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const left = now === null ? null : Date.parse(startsAt) - now;
  if (left !== null && left <= 0) {
    return (
      <div className={styles.countdown}>
        <p className={styles.countdownOpen}>{t.open}</p>
        <p className={styles.countdownDate}>{dateLine}</p>
      </div>
    );
  }

  const seconds = left === null ? null : Math.floor(left / 1000);
  const days = seconds === null ? null : Math.floor(seconds / 86400);
  const cells: [string, string][] = [
    [days === null ? "–" : String(days), t.days(days ?? 0)],
    [seconds === null ? "–" : pad(Math.floor((seconds % 86400) / 3600)), "h"],
    [seconds === null ? "–" : pad(Math.floor((seconds % 3600) / 60)), "min"],
    [seconds === null ? "–" : pad(seconds % 60), "s"],
  ];

  return (
    <div className={styles.countdown}>
      <p className={styles.countdownLabel}>{t.label}</p>
      {/* A ticking clock read aloud every second helps no one: the date line below says it once. */}
      <div className={styles.countdownCells} aria-hidden>
        {cells.map(([value, unit], i) => (
          <span key={i} className={styles.countdownCell}>
            {/* Keyed by value: the number that changed replays its tick. */}
            <b key={value}>{value}</b>
            <i>{unit}</i>
          </span>
        ))}
      </div>
      <p className={styles.countdownDate}>{dateLine}</p>
    </div>
  );
}
