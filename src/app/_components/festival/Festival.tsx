/* eslint-disable @next/next/no-img-element -- hand-tuned srcset on local, pre-optimized art */
import type { CSSProperties, ReactNode } from "react";
import EndemitLogo from "@/app/_components/icon/EndemitLogo";
import LanguageSwitcher from "@/app/_components/ui/LanguageSwitcher";
import FestivalAccount from "./FestivalAccount";
import BoilDefs from "./BoilDefs";
import DomeMark from "./DomeMark";
import Ridge from "./Ridge";
import FestivalNewsletter from "./FestivalNewsletter";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/util/formatting";
import { festivalCopy, type FestivalLocale } from "./copy";
import type { FestivalData, TimelineStep } from "./data";
import { ClipPlayer, FilmPlayer, LoopVideo, MapViewer, Reel, SceneMotion, SectionNav, ShyCreatures, SoundToggle } from "./motion";
import Gallery from "./Gallery";
import { AERIAL, findPhoto, GALLERY, PLACE } from "./photos";
import TicketBuilder from "./TicketBuilder";
import styles from "./festival.module.css";

const ART = "/images/festival/2027";
const ROOT_ID = "festival-2027";

const css = (vars: Record<string, string | number>) => vars as CSSProperties;

/** Illustration layer with a small and a large source. */
function Layer({
  name,
  widths,
  ratio,
  sizes,
  className,
  eager,
  style,
}: {
  name: string;
  widths: [number, number];
  ratio: number;
  sizes: string;
  className?: string;
  eager?: boolean;
  style?: CSSProperties;
}) {
  const [large, small] = widths;
  return (
    <img
      className={className}
      style={style}
      src={`${ART}/${name}-${small}.webp`}
      srcSet={`${ART}/${name}-${small}.webp ${small}w, ${ART}/${name}-${large}.webp ${large}w`}
      sizes={sizes}
      width={large}
      height={Math.round(large * ratio)}
      alt=""
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
    />
  );
}

/** Heading with the word repeated behind itself. */
function Echo({ children, as: Tag = "h2" }: { children: string; as?: "h1" | "h2" }) {
  return (
    <Tag className={`${styles.display} ${styles.boil}`}>
      <span className={styles.echo}>
        {[1, 2, 3].map(i => (
          <span key={i} aria-hidden style={css({ "--i": i })}>
            {children}
          </span>
        ))}
        <span>{children}</span>
      </span>
    </Tag>
  );
}

function Creature({ n, style }: { n: number; style: Record<string, string | number> }) {
  return (
    <img
      className={styles.creature}
      data-shy
      style={css(style)}
      src={`${ART}/creature-${n}.webp`}
      width={200}
      height={266}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}

/** A row of creatures peeking over the top edge of a section. */
function CreatureRow({ spots }: { spots: [n: number, x: string, w: number][] }) {
  return (
    <div className={styles.creatureRow} aria-hidden>
      <div className={styles.creatureMask}>
        {spots.map(([n, x, w], i) => (
          <Creature key={i} n={n} style={{ "--x": x, "--w": `${w}px`, "--i": i }} />
        ))}
      </div>
    </div>
  );
}

type Shot = ({ photo: string } | { loop: string }) & {
  span: number;
  wide: number;
  tilt: number;
  drop?: string;
  frame?: "tall" | "lower" | "panorama";
};

const DAY: Shot[] = [
  { photo: "smoke-dance-2", span: 6, wide: 7, tilt: -0.8 },
  { photo: "sunbeam-tree", span: 3, wide: 3, tilt: 1.6, drop: "1.4rem" },
  { loop: "meadow", span: 3, wide: 2, tilt: -1.4 },
  { photo: "river", span: 4, wide: 4, tilt: 1.1, frame: "lower" },
  { photo: "sign-tree", span: 2, wide: 2, tilt: -2.1, drop: "-1rem" },
  { loop: "camp", span: 2, wide: 2, tilt: 1.8 },
  { photo: "watermelon", span: 4, wide: 4, tilt: -1.2 },
  { loop: "smoke", span: 2, wide: 3, tilt: -1.7, frame: "tall" },
  { photo: "grass-crew", span: 6, wide: 7, tilt: 0.7 },
  { photo: "dancers", span: 3, wide: 2, tilt: -1.5, frame: "tall" },
  { photo: "blue-smoke", span: 3, wide: 3, tilt: 1.3, drop: "1rem" },
  { photo: "curtain-path", span: 2, wide: 3, tilt: -1.1, frame: "tall" },
  { photo: "dome-dj", span: 4, wide: 6, tilt: 0.9 },
];

const NIGHT: Shot[] = [
  { photo: "blue-floor", span: 6, wide: 7, tilt: 0.9 },
  { photo: "disco", span: 3, wide: 3, tilt: -1.6, frame: "tall" },
  { loop: "lasers", span: 3, wide: 2, tilt: 1.7, drop: "1.2rem" },
  { photo: "teal-crowd", span: 6, wide: 5, tilt: -0.7, frame: "lower" },
  { photo: "blue-beam", span: 3, wide: 3, tilt: 1.4 },
  { photo: "violet-beam", span: 3, wide: 2, tilt: -1.9, drop: "-0.8rem" },
  { loop: "hands", span: 3, wide: 2, tilt: 1.2 },
  { photo: "purple-laser", span: 3, wide: 3, tilt: -1.2, drop: "1rem", frame: "tall" },
  { photo: "night-bar", span: 6, wide: 6, tilt: 0.8 },
  { photo: "green-laser", span: 2, wide: 3, tilt: 1.8, frame: "tall" },
  { photo: "silhouettes", span: 2, wide: 3, tilt: -1.4 },
  { photo: "laser-dome-3", span: 2, wide: 3, tilt: 1.1 },
  { photo: "pink-sky", span: 6, wide: 6, tilt: -0.6, frame: "panorama" },
  { photo: "lantern-line", span: 6, wide: 7, tilt: 0.7 },
  { photo: "green-dome", span: 6, wide: 5, tilt: -1 },
];

function ShotFigure({ shot, tone, labels }: { shot: Shot; tone: "day" | "night"; labels: { open: string; close: string; gallery: string } }) {
  const item = "photo" in shot ? findPhoto(shot.photo) : null;
  const frame = shot.frame ?? (item && item.w > item.h ? "wide" : "small");
  const mobileWidth = frame === "panorama" ? 108 : frame === "small" ? 26 : 54;
  const vars = css({
    "--span": shot.span,
    "--span-wide": shot.wide,
    "--tilt": `${shot.tilt}deg`,
    "--drop": shot.drop ?? "0",
    "--ratio": item ? `${item.w} / ${item.h}` : "9 / 16",
  });
  return (
    <figure className={`${styles.shot} ${styles.jitter}`} data-tone={tone} data-frame={frame} style={vars}>
      {item ? (
        <button type="button" data-gallery={item.slug} aria-label={`${labels.gallery} · ${GALLERY.indexOf(item) + 1}`}>
          <img
            src={`${ART}/photo-${item.slug}-640.webp`}
            srcSet={`${ART}/photo-${item.slug}-640.webp 640w, ${ART}/photo-${item.slug}.webp ${item.w}w`}
            sizes={`(max-width: 700px) ${mobileWidth}vw, (max-width: 900px) ${Math.round((shot.span / 6) * 100)}vw, ${Math.round((shot.wide / 12) * 1100)}px`}
            width={item.w}
            height={item.h}
            alt=""
            loading="lazy"
            decoding="async"
          />
        </button>
      ) : (
        <ClipPlayer
          src={`${ART}/motion/loop-${(shot as { loop: string }).loop}.mp4`}
          poster={`${ART}/motion/loop-${(shot as { loop: string }).loop}.webp`}
          openLabel={labels.open}
          closeLabel={labels.close}
        />
      )}
    </figure>
  );
}

/** Two ring fields drifting across each other. */
function Pattern() {
  return (
    <div className={styles.pattern} aria-hidden>
      <span />
      <span />
    </div>
  );
}


/** The three painted tents (sotori.png), height over width. */
const TENT_RATIOS = [0.7117, 0.6679, 0.5322];

function Tent({ n, x, size, lift = 0, lit = false, flip = false }: { n: 1 | 2 | 3; x: string; size: number; lift?: number; lit?: boolean; flip?: boolean }) {
  return (
    <span className={styles.tent} data-lit={lit || undefined} data-flip={flip || undefined} style={css({ "--x": x, "--s": size, "--lift": lift })}>
      <img src={`${ART}/tent-${n}-520.webp`} srcSet={`${ART}/tent-${n}-280.webp 280w, ${ART}/tent-${n}-520.webp 520w`} sizes={`${size}vw`} width={520} height={Math.round(520 * TENT_RATIOS[n - 1])} alt="" loading="lazy" decoding="async" />
    </span>
  );
}

/** A small night creature (endemitki_v2.png) that ducks away from the pointer. */
function Imp({ n, x, size = 3, lift = 0 }: { n: number; x: string; size?: number; lift?: number }) {
  return <img className={styles.imp} data-shy="duck" style={css({ "--x": x, "--s": size, "--lift": lift, "--i": n })} src={`${ART}/sprite-${n}-160.webp`} srcSet={`${ART}/sprite-${n}-80.webp 80w, ${ART}/sprite-${n}-160.webp 160w`} sizes="60px" width={160} height={224} alt="" loading="lazy" decoding="async" />;
}

/** The line up before any name is out: a heading and a promise, nothing that moves. */
/** Earlier editions whose event page still carries the full line up. */
const PAST_LINEUPS = [
  { year: 2026, uid: "endemit-festival-2026" },
  { year: 2025, uid: "endemit-festival-2025" },
  { year: 2024, uid: "x" },
];

function LineupSoon({ title, soon, claim, note, past, pastHint }: { title: string; soon: string; claim: string; note: string; past: string; pastHint: string }) {
  return (
    <div className={styles.lineup} id="lineup">
      <div className={styles.lineupHead}>
        <h3 className={styles.boilSmall}>{title}</h3>
        <span className={styles.tag}>{soon}</span>
      </div>
      {/* The missing names are the point, said plainly. */}
      <p className={styles.lineupClaim}>{claim}</p>
      <p className={styles.dim}>{note}</p>
      {/* This year is blind; the last editions show the kind of names to expect. */}
      <div className={styles.lineupPast}>
        <p className={styles.lineupPastLabel}>{past}</p>
        <ul>
          {PAST_LINEUPS.map(({ year, uid }) => (
            <li key={uid}>
              <Link href={`/events/${uid}#lineup`} target="_blank" rel="noopener" aria-label={`${pastHint} ${year}`}>
                <b>{year}</b>
                <span>
                  {pastHint} <i aria-hidden>↗</i>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function stepState(step: TimelineStep, now: number) {
  if (now > Date.parse(step.until)) return "done";
  return now >= Date.parse(step.from) ? "now" : "next";
}

function Scene({ className, children, id }: { className: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className={`${styles.section} ${className}`} data-scene>
      {children}
    </section>
  );
}

type Legal = { text: string; links: { href: string; label: string }[] } | null;

export default function Festival({ locale, data, legal = null }: { locale: FestivalLocale; data: FestivalData; legal?: Legal }) {
  const t = festivalCopy[locale];
  const now = Date.now();
  const dateFormat = new Intl.DateTimeFormat(locale === "sl" ? "sl-SI" : "en-GB", { day: "numeric", month: "short", timeZone: "Europe/Ljubljana" });
  const clipLabels = { open: t.clipOpen, close: t.clipClose, gallery: t.galleryAll };
  // The batch on sale, or the next one to open: later batches fade with distance from it.
  const current = Math.max(0, data.timeline.findIndex(step => stepState(step, now) !== "done"));
  return (
    <main id={ROOT_ID} className={styles.root} lang={locale}>
      <SceneMotion rootId={ROOT_ID} />
      <ShyCreatures rootId={ROOT_ID} />
      <SectionNav label={t.navLabel} items={t.nav} />
      <BoilDefs />

      {/* ---- sky ---- */}
      <header className={styles.hero} data-scene>
        <Link href="/" className={`${styles.tag} ${styles.home}`}>
          ← {t.home}
        </Link>
        <LanguageSwitcher className={styles.language} />
        <FestivalAccount locale={locale} />
        <div className={styles.heroPin}>
          <picture>
            <source
              type="image/avif"
              srcSet={`${ART}/sky-800.avif 800w, ${ART}/sky-1000.avif 1000w, ${ART}/sky-1400.avif 1400w`}
              // Phones take the 1000 px file: the 1400 px one arrives seconds later on a slow connection.
              sizes="(max-width: 700px) 92vw, 100vw"
            />
            <img className={styles.sky} src={`${ART}/sky-fallback.webp`} width={1400} height={1253} alt="" fetchPriority="high" decoding="async" />
          </picture>
          <Layer name="stars" widths={[1600, 900]} ratio={0.7808} sizes="(max-width: 700px) 82vw, 100vw" className={styles.stars} eager />
          <Layer name="stars" widths={[1600, 900]} ratio={0.7808} sizes="(max-width: 700px) 82vw, 100vw" className={`${styles.stars} ${styles.starsB}`} eager />

          <div className={styles.mark}>
            <h1 className={styles.markTitle}>
              <DomeMark />
              <span className={`${styles.logo} ${styles.boil}`} role="img" aria-label="Endemit">
                <EndemitLogo />
              </span>
              <span className={`${styles.festivalWord} ${styles.boilSmall}`}>FESTIVAL</span>
            </h1>
            <p className={styles.dateline}>
              <b>{t.dateline}</b> {t.year} · {t.place}
            </p>
            <div className={styles.heroActions}>
              <a className={`${styles.tag} ${styles.tagSolid} ${styles.jitter}`} href="#tickets">
                {t.cta}
              </a>
            </div>
          </div>

          <Layer name="hill-far" widths={[1600, 900]} ratio={0.4331} sizes="max(100vw, 900px)" className={styles.heroHill} eager />
          <div className={styles.heroForest} aria-hidden>
            <Layer name="forest" widths={[1600, 900]} ratio={0.5458} sizes="max(100vw, 760px, 90svh)" className={styles.forestImage} eager />
          </div>
          <a className={styles.scrollHint} href="#about">{t.scroll} ↓</a>
        </div>
      </header>

      {/* ---- about, on the far hill ---- */}
      <Scene className={styles.about} id="about">
        {/* The place itself comes first: the river, the meadow and the woods
            from the air, as still photographs. Each opens in the gallery. */}
        <div className={`${styles.inner} ${styles.aerial}`}>
          {AERIAL.map((item, i) => (
            <figure key={item.slug} className={styles.shot}>
              {/* The Drava as five drawn lines, running behind the wide picture at
                  the height of the river in it: in from the left on scroll, out
                  to the right. */}
              {i === 0 ? (
                <svg className={styles.river} viewBox="0 0 1000 170" aria-hidden data-scene>
                  <path pathLength={1} d="M-20,94 C90,14 190,151 330,86 S560,11 690,90 S880,155 1020,61" />
                  <path pathLength={1} d="M-20,119 C100,47 200,166 340,112 S570,43 700,115 S890,169 1020,90" />
                  <path pathLength={1} d="M-20,68 C80,-4 180,126 320,61 S550,-11 680,65 S870,133 1020,36" />
                  <path pathLength={1} d="M-20,146 C95,74 205,192 345,138 S575,70 705,142 S895,194 1020,116" />
                  <path pathLength={1} d="M-20,42 C75,-30 175,100 315,35 S545,-37 675,39 S865,107 1020,10" />
                </svg>
              ) : null}
              <button type="button" data-gallery={item.slug} aria-label={`${t.galleryAll} · ${GALLERY.indexOf(item) + 1}`}>
                <img
                  src={`${ART}/photo-${item.slug}-640.webp`}
                  srcSet={`${ART}/photo-${item.slug}-640.webp 640w, ${ART}/photo-${item.slug}.webp ${item.w}w`}
                  sizes={i === 0 ? "(max-width: 1100px) 92vw, 1088px" : "(max-width: 760px) 45vw, 260px"}
                  width={item.w}
                  height={item.h}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </button>
            </figure>
          ))}
        </div>
        <div className={`${styles.inner} ${styles.aboutGrid}`}>
          <div>
            <Echo>{t.aboutTitle}</Echo>
          </div>
          <div>
            {t.about.map((paragraph, i) => (
              <p key={i} className={styles.lede}>
                {paragraph}
              </p>
            ))}
            <p className={`${styles.motto} ${styles.boilSmall}`}>
              {/* The last line returns once more in the footer. */}
              {t.motto.map(line => (
                <span key={line}>{line}</span>
              ))}
            </p>
          </div>
        </div>
      </Scene>

      {/* ---- film, on the middle hill ---- */}
      <Scene className={styles.film} id="impressions">
        {/* No heading: the film is the section. Two silent clips flank it on wide screens. */}
        <div className={`${styles.inner} ${styles.filmStage}`}>
          {(["smoke", "hands"] as const).map(clip => (
            <div key={clip} className={styles.filmSide} aria-hidden>
              <LoopVideo src={`${ART}/motion/loop-${clip}.mp4`} poster={`${ART}/motion/loop-${clip}.webp`} label="" />
            </div>
          ))}
          <FilmPlayer
            src={`${ART}/motion/film.mp4`}
            poster={`${ART}/motion/film.webp`}
            loop={{ src: `${ART}/motion/loop-green.mp4`, poster: `${ART}/motion/film.webp` }}
            playLabel={t.filmCta}
            closeLabel={t.filmClose}
          />
        </div>
      </Scene>

      {/* ---- collage, on the near hill ---- */}
      <Scene className={styles.vibe}>
        <Layer name="hill-near" widths={[1600, 900]} ratio={0.5843} sizes="max(100vw, 900px)" className={styles.edge} style={css({ "--depth": 22 })} />
        <div className={styles.inner}>
          {data.showLineup ? null : <LineupSoon title={t.lineupTitle} soon={t.lineupSoon} claim={t.lineupClaim} note={t.lineup} past={t.lineupPast} pastHint={t.lineupPastHint} />}
          <div className={styles.collage} id="gallery">
            <div className={styles.strip} role="group" aria-label={t.galleryDay} tabIndex={0}>
              {DAY.map((shot, i) => (
                <ShotFigure key={i} shot={shot} tone="day" labels={clipLabels} />
              ))}
            </div>
            <div className={styles.trip}>
              <picture>
                <source type="image/avif" srcSet={`${ART}/sky-800.avif 800w, ${ART}/sky-1000.avif 1000w, ${ART}/sky-1400.avif 1400w`} sizes="(max-width: 700px) 92vw, 100vw" />
                <img className={styles.tripSky} src={`${ART}/sky-fallback.webp`} width={1400} height={1253} alt="" loading="lazy" decoding="async" />
              </picture>
              <Layer name="stars" widths={[1600, 900]} ratio={0.7808} sizes="(max-width: 700px) 82vw, 100vw" className={styles.tripStars} />
              <Layer name="stars" widths={[1600, 900]} ratio={0.7808} sizes="(max-width: 700px) 82vw, 100vw" className={`${styles.tripStars} ${styles.tripStarsB}`} />
              {/* The camp under the stars: a few tents, two with a lamp on. */}
              <div className={styles.camp} aria-hidden>
                <Ridge far />
                <Ridge />
                <Tent n={1} x="9%" size={17} lift={4} />
                <Tent n={3} x="27%" size={10} lift={38} flip />
                <Tent n={2} x="44%" size={15} lit />
                <Tent n={2} x="62%" size={9} lift={34} flip />
                <Tent n={3} x="79%" size={16} lift={2} lit />
                <Tent n={1} x="95%" size={10} lift={30} flip />
                <Imp n={2} x="19%" size={3.4} lift={26} />
                <Imp n={1} x="54%" size={2.6} lift={34} />
                <Imp n={6} x="88%" size={3.2} lift={30} />
              </div>
              <div className={styles.tripWords}>
                <div className={`${styles.tripEcho} ${styles.boil}`}>
                  {[0, 1, 2, 3].map(i => (
                    <span key={i} aria-hidden={i > 0 || undefined} style={css({ "--i": i })}>
                      {t.nightWord}
                    </span>
                  ))}
                </div>
                <p className={styles.tripSub}>
                  <b>{t.nightSub[0]}</b>
                  <br />
                  {t.nightSub[1]}
                </p>
              </div>
            </div>
            <div className={styles.strip} role="group" aria-label={t.galleryNight} tabIndex={0}>
              {NIGHT.map((shot, i) => (
                <ShotFigure key={i} shot={shot} tone="night" labels={clipLabels} />
              ))}
            </div>
          </div>
          <p className={styles.collageMore}>
            <button type="button" className={styles.tag} data-gallery="">
              {t.galleryAll} →
            </button>
          </p>
        </div>
      </Scene>

      {/* ---- forest: releases and tickets ---- */}
      <Scene className={styles.forest} id="tickets">
        {/* The dome stands in the clearing painted into the forest layer: in
            front of the back treetops, behind the bushes with the glowing rim.
            The forest is drawn twice, the second copy clipped to those bushes. */}
        <div className={styles.forestEdge} aria-hidden>
          <Layer name="forest" widths={[1600, 900]} ratio={0.5458} sizes="max(100vw, 900px)" className={styles.forestImage} />
          <div className={styles.dome} data-dome>
            <Layer name="dome" widths={[720, 420]} ratio={0.3293} sizes="(max-width: 900px) 190px, 21vw" />
          </div>
          {(
            [
              [1, "5.8%", "48.9%"],
              [6, "37.2%", "48.1%"],
              [2, "93.3%", "41.5%"],
            ] as const
          ).map(([n, x, y], i) => (
            <img key={x} className={styles.lurker} data-shy="duck" style={css({ "--x": x, "--y": y, "--i": i })} src={`${ART}/creature-${n}.webp`} width={200} height={266} alt="" loading="lazy" decoding="async" />
          ))}
          <Layer name="forest" widths={[1600, 900]} ratio={0.5458} sizes="max(100vw, 900px)" className={styles.forestFront} />
          {/* Lasers fan out of the dome's light, towards whoever is looking. */}
          <div className={styles.lasers}>
            {(
              [
                [-64, "cone", 4.2], [-47, "line", 2.9], [-33, "cone", 5.1], [-18, "line", 3.7], [-5, "cone", 3.3],
                [9, "line", 2.6], [24, "cone", 4.7], [38, "line", 3.1], [53, "cone", 3.9], [66, "line", 4.4],
              ] as const
            ).map(([angle, kind, duration], i) => (
              <span key={angle} data-kind={kind} style={css({ "--a": `${angle}deg`, "--i": i, "--d": `${duration}s` })} />
            ))}
          </div>
        </div>
        <div className={styles.inner}>
          <Echo>{t.ticketsTitle}</Echo>
          <p className={styles.lede} style={{ marginTop: "1.4rem" }}>
            {t.ticketsIntro}
          </p>

          <TicketBuilder locale={locale} offers={data.offers} salesOpen={data.salesOpen} />

          <h3 className={styles.timelineTitle}>{t.timelineTitle}</h3>
          <ol className={styles.timeline}>
            {data.timeline.map((step, index) => {
              const state = stepState(step, now);
              return (
                <li key={step.title} className={styles.step} data-state={state} style={css({ "--rise": index, "--far": Math.max(0, index - current) })}>
                  <span className={styles.stepDot} aria-hidden />
                  <span className={styles.stepTitle}>{step.title}</span>
                  <span className={styles.stepPrice}>{step.price === null ? "" : formatPrice(step.price)}</span>
                  <span className={styles.stepMeta}>
                    {dateFormat.format(new Date(step.from))} – {dateFormat.format(new Date(step.until))}
                    {step.description ? ` · ${step.description}` : ""}
                  </span>
                  {state === "next" ? null : (
                    <span className={`${styles.stepStamp} ${styles.jitter}`}>{state === "now" ? t.timelineNow : t.timelineDone}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </Scene>

      {/* ---- map ---- */}
      <Scene className={styles.map} id="map">
        <div className={styles.inner}>
          <Echo>{t.mapTitle}</Echo>
          <p className={styles.lede} style={{ marginTop: "1.4rem" }}>
            {t.mapIntro}
          </p>
          <p className={styles.notice}>{t.mapNote}</p>
          <MapViewer
            preview={`/images/festival/map-${locale}`}
            src={`/images/festival/map-${locale}.webp`}
            alt={t.mapTitle}
            width={1500}
            height={2143}
            openLabel={t.mapOpen}
            closeLabel={t.mapClose}
          />
        </div>
      </Scene>

      {/* ---- practical, down among the trees ---- */}
      <Scene className={styles.info} id="info">
        <Pattern />
        <div className={styles.inner}>
          <Echo>{t.infoTitle}</Echo>
          <div className={styles.infoGrid}>
            {[t.stay[0], t.food[0], t.wallet, t.location].map(block => (
              <div key={block.title} className={styles.infoItem}>
                <h3>{block.title}</h3>
                <p>{block.paragraphs[0]}</p>
                {block.note ? <p className={styles.infoNote}>{block.note}</p> : null}
              </div>
            ))}
          </div>
          <Reel prevLabel={t.reelPrev} nextLabel={t.reelNext}>
            {PLACE.map((item, i) => (
              <button key={item.slug} type="button" className={styles.jitter} data-gallery={item.slug} aria-label={`${t.galleryAll} · ${GALLERY.indexOf(item) + 1}`} style={css({ "--tilt": `${[-1.4, 1.1, -0.7, 1.6, -1.2][i % 5]}deg`, "--ratio": `${item.w} / ${item.h}` })}>
                <img src={`${ART}/photo-${item.slug}-640.webp`} width={item.w} height={item.h} alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </Reel>
          <p style={{ marginTop: "2rem" }}>
            <Link className={`${styles.tag} ${styles.jitter}`} href="/festival/info">
              {t.infoMore} →
            </Link>
          </p>
        </div>
        <div className={styles.grove} aria-hidden>
          <div className={styles.tree} style={css({ "--w": "min(44vw, 380px)", "--x": "-6%", "--depth": 38 })}>
            <Layer name="tree-b" widths={[720, 420]} ratio={1.4739} sizes="(max-width: 860px) 44vw, 380px" />
            <Creature n={2} style={{ "--w": "17%", "--x": "56%", "--b": "44%", "--i": 2 }} />
          </div>
          <div className={styles.tree} style={css({ "--w": "min(40vw, 330px)", "--x": "20%", "--depth": 22 })}>
            <Layer name="tree-a" widths={[760, 440]} ratio={0.9481} sizes="(max-width: 860px) 40vw, 330px" />
          </div>
          <Tent n={2} x="58%" size={13} />
          <div className={styles.tree} style={css({ "--w": "min(34vw, 270px)", "--r": "-3%", "--depth": 30 })}>
            <Layer name="tree-c" widths={[520, 320]} ratio={1.3022} sizes="(max-width: 860px) 34vw, 270px" />
          </div>
        </div>
      </Scene>

      {/* ---- newsletter ---- */}
      <Scene className={styles.outro} id="newsletter">
        <CreatureRow spots={[[5, "14%", 50], [3, "74%", 40]]} />
        <div className={styles.inner}>
          <Echo>{t.newsletterTitle}</Echo>
          <div className={styles.newsletter}>
            <FestivalNewsletter locale={locale} description={t.newsletterText} />
          </div>
        </div>
      </Scene>

      <footer className={styles.foot} data-scene>
        <Link href="/" className={`${styles.footLogo} ${styles.boilSmall}`} aria-label="Endemit">
          <EndemitLogo />
        </Link>
        <span>
          {t.dateline} {t.year} · {t.place}
        </span>
        <Link href="/events">{t.allEvents} →</Link>
        <Link href="/festival/info">{t.infoMore}</Link>
        <LanguageSwitcher className={styles.footLanguage} />
        {legal ? (
          <p className={styles.legal}>
            {legal.text}
            {legal.links.map(link => (
              <span key={link.href}>
                {" · "}
                <Link href={link.href}>{link.label}</Link>
              </span>
            ))}
          </p>
        ) : null}
      </footer>

      <Gallery photos={GALLERY} labels={{ title: t.galleryAll, close: t.galleryClose, previous: t.galleryPrevious, next: t.galleryNext }} />
      <SoundToggle onLabel={t.soundOn} offLabel={t.soundOff} />
    </main>
  );
}
