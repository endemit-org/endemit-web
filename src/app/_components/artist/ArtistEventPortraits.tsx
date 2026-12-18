"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import ImageWithFallback from "@/app/_components/content/ImageWithFallback";
import { ArtistEventPortrait } from "@/domain/artist/types/artistEventPortrait";
import { formatEventDate } from "@/lib/util/formatting";

interface Props {
  name: string;
  portraits: ArtistEventPortrait[];
}

// Prints pinned slightly askew; they straighten when picked up (hover).
const TILTS = ["-rotate-1", "rotate-1", "-rotate-[0.5deg]", "rotate-[1.5deg]"];

const yearOf = (date: Date | null) =>
  date ? String(new Date(date).getFullYear()) : null;

/**
 * Archive strip of the artist's events, newest first, each shown by the
 * artwork the event made for them (or the event promo image when it made
 * none). Every print links to its event.
 */
export default function ArtistEventPortraits({ name, portraits }: Props) {
  const t = useTranslations("artists.portraits");
  const locale = useLocale() as "sl" | "en";
  const scrollRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  // The page is static, so "upcoming" is decided on the client, after mount.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const el = scrollRef.current;
    if (!el) return;

    const update = () =>
      setEdges({
        start: el.scrollLeft <= 4,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
      });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  if (portraits.length === 0) return null;

  const scrollBy = (direction: 1 | -1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  };

  const years = portraits.map(p => yearOf(p.dateStart)).filter(Boolean);
  const span =
    years.length > 0 && years[0] !== years[years.length - 1]
      ? `${years[years.length - 1]}–${years[0]}`
      : (years[0] ?? "");

  const arrowClass =
    "backdrop-blur-lg py-1 px-3 text-neutral-300 text-sm uppercase font-bold border border-neutral-700 hover:border-neutral-300 transition-colors disabled:opacity-30 disabled:pointer-events-none";

  return (
    <section className="relative z-10">
      <div className="flex items-end justify-between gap-x-4">
        <div>
          <h2 className="text-3xl text-neutral-200">{t("title", { name })}</h2>
          <p className="font-heading uppercase tracking-wide text-neutral-500 mt-1">
            {t("summary", { count: portraits.length })}
            {span && ` · ${span}`}
          </p>
        </div>
        <div className="flex gap-x-2 max-sm:hidden">
          <button
            type="button"
            className={arrowClass}
            onClick={() => scrollBy(-1)}
            disabled={edges.start}
            aria-label={t("previous")}
          >
            ←
          </button>
          <button
            type="button"
            className={arrowClass}
            onClick={() => scrollBy(1)}
            disabled={edges.end}
            aria-label={t("next")}
          >
            →
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="mt-4 flex gap-x-4 overflow-x-auto py-6 px-1 snap-x snap-proximity [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          overscrollBehaviorX: "contain",
          maskImage: edges.end
            ? undefined
            : "linear-gradient(to right, black calc(100% - 4rem), transparent)",
        }}
      >
        {portraits.map((portrait, index) => {
          const isUpcoming =
            now !== null &&
            portrait.dateEnd !== null &&
            new Date(portrait.dateEnd).getTime() > now;
          const date =
            portrait.dateStart && portrait.dateEnd
              ? formatEventDate(
                  new Date(portrait.dateStart),
                  new Date(portrait.dateEnd),
                  locale
                )
              : null;
          const meta = [date, portrait.stage].filter(Boolean).join(" · ");

          const card = (
            <>
              <div
                className={clsx(
                  "relative overflow-hidden bg-neutral-900 h-[300px] sm:h-[360px] lg:h-[420px]",
                  "shadow-[0_6px_7px_rgba(0,0,0,0.4)] transition-transform duration-300 ease-out",
                  "group-hover:rotate-0 group-hover:-translate-y-2 group-focus-visible:rotate-0",
                  TILTS[index % TILTS.length]
                )}
                style={{
                  aspectRatio: `${portrait.width} / ${portrait.height}`,
                }}
              >
                <div className="absolute inset-0 border-[10px] z-20 border-neutral-100 scale-125 group-hover:scale-100 transition-transform duration-300 pointer-events-none" />
                {isUpcoming && (
                  <span className="absolute top-3 left-3 z-10 backdrop-blur-lg py-1 px-3 w-fit text-neutral-300 text-sm uppercase font-bold border border-neutral-700">
                    {t("upcoming")}
                  </span>
                )}
                <ImageWithFallback
                  src={portrait.image?.src}
                  alt={
                    portrait.image?.alt ??
                    (portrait.isPortrait
                      ? t("alt", { name, event: portrait.eventName })
                      : portrait.eventName)
                  }
                  placeholder={portrait.image?.placeholder || undefined}
                  fill
                  sizes="(max-width: 640px) 240px, 340px"
                  loading="lazy"
                  className="object-cover"
                />
              </div>
              <div className="mt-4 px-1">
                <h3 className="text-xl leading-tight text-neutral-200 group-hover:text-white">
                  {portrait.eventName}
                </h3>
                {meta && (
                  <p className="font-heading uppercase tracking-wide text-sm text-neutral-500 mt-0.5">
                    {meta}
                  </p>
                )}
                {portrait.billedAs && (
                  <p className="text-sm text-neutral-400 mt-0.5">
                    {t("billedAs", { name: portrait.billedAs })}
                  </p>
                )}
              </div>
            </>
          );

          return (
            <div
              key={portrait.key}
              className="flex flex-shrink-0 gap-x-4 snap-start"
            >
              {portrait.link ? (
                <Link
                  href={portrait.link}
                  target={portrait.link.startsWith("http") ? "_blank" : "_self"}
                  className="group flex-shrink-0 outline-none"
                  style={{ width: "min-content" }}
                >
                  {card}
                </Link>
              ) : (
                <div
                  className="group flex-shrink-0"
                  style={{ width: "min-content" }}
                >
                  {card}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
