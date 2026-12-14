import QRCode from "qrcode";
import {
  ENDEMIT_LOGO_PATHS,
  ENDEMIT_LOGO_VIEWBOX,
} from "@/app/_components/icon/endemitLogoPaths";

/**
 * The Endemit QR code: one fixed look, drawn as plain vector paths.
 *
 * `qrcode` only computes the module matrix here; the drawing is ours, so that
 * neighbouring modules can merge into rounded, flowing shapes and the real
 * Endemit wordmark can sit in the middle as vector outlines. The output has no
 * clip paths, masks, embedded images or fonts — only filled paths — because
 * these files go to printers and into layout software, where anything fancier
 * is what tends to break.
 *
 * All geometry is in module units; the viewBox does the scaling.
 */

const DARK = "#000000";
const LIGHT = "#ffffff";

/** Quiet zone, in modules. Four is what the QR specification asks for. */
const QUIET_ZONE = 4;

/** Corner radius of a module. Half a module turns a lone module into a dot. */
const RADIUS = 0.5;

/** Size of a finder pattern ("eye"), in modules. Fixed by the QR standard. */
const FINDER_SIZE = 7;

/** Width of the cleared band behind the logo, as a share of the code width. */
const LOGO_ZONE_SHARE = 0.45;

/** Clear space between the logo and the modules around it, in modules. */
const LOGO_PADDING_X = 0.75;
const LOGO_PADDING_Y = 0.6;

/** Pixel size written on the root element; the artwork itself is scale-free. */
const OUTPUT_SIZE = 1024;

interface Zone {
  x: number;
  y: number;
  width: number;
  height: number;
}

const inZone = (zone: Zone, x: number, y: number) =>
  x >= zone.x &&
  x < zone.x + zone.width &&
  y >= zone.y &&
  y < zone.y + zone.height;

/** Trims float noise so the file stays small and diff-friendly. */
const n = (value: number) => String(Math.round(value * 1000) / 1000);

/** Smallest odd integer that is not below `value`. */
const oddCeil = (value: number) => {
  const ceiled = Math.ceil(value);
  return ceiled % 2 === 1 ? ceiled : ceiled + 1;
};

/** Odd integer nearest to `value`. */
const oddRound = (value: number) => {
  const floored = Math.floor(value);
  const lowerOdd = floored % 2 === 1 ? floored : floored - 1;
  return value - lowerOdd <= 1 ? lowerOdd : lowerOdd + 2;
};

/** Clockwise rounded rectangle. */
function roundedRect(
  x: number,
  y: number,
  size: number,
  radius: number
): string {
  const r = n(radius);
  return (
    `M${n(x + radius)},${n(y)}` +
    `h${n(size - 2 * radius)}a${r},${r} 0 0 1 ${r},${r}` +
    `v${n(size - 2 * radius)}a${r},${r} 0 0 1 -${r},${r}` +
    `h-${n(size - 2 * radius)}a${r},${r} 0 0 1 -${r},-${r}` +
    `v-${n(size - 2 * radius)}a${r},${r} 0 0 1 ${r},-${r}Z`
  );
}

/**
 * The cleared band in the middle that holds the logo.
 *
 * The wordmark is roughly five times wider than tall, so the band is a wide
 * strip rather than the usual square. Both sides are odd numbers of modules:
 * a QR code always has an odd module count, so only an odd band centres on
 * the grid without cutting modules in half.
 */
function getLogoLayout(size: number) {
  const zoneWidth = oddRound(size * LOGO_ZONE_SHARE);
  const logoWidth = zoneWidth - 2 * LOGO_PADDING_X;
  const scale = logoWidth / ENDEMIT_LOGO_VIEWBOX.width;
  const logoHeight = ENDEMIT_LOGO_VIEWBOX.height * scale;
  const zoneHeight = oddCeil(logoHeight + 2 * LOGO_PADDING_Y);

  const zone: Zone = {
    x: (size - zoneWidth) / 2,
    y: (size - zoneHeight) / 2,
    width: zoneWidth,
    height: zoneHeight,
  };

  return {
    zone,
    scale,
    logoX: (size - logoWidth) / 2,
    logoY: (size - logoHeight) / 2,
  };
}

/**
 * Renders `text` (a URL) as the styled Endemit QR code and returns the SVG
 * markup. Runs anywhere — it touches neither the DOM nor Node APIs.
 *
 * Error correction is fixed at "H" (about 30% of the code can be lost): the
 * logo band deliberately wipes out roughly 6-9% of the modules, and print
 * wear comes on top of that.
 *
 * @throws if `text` is too long to fit in a QR code.
 */
export function renderEndemitQrSvg(text: string): string {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "H" });
  const size = modules.size;

  const finders: Zone[] = [
    { x: 0, y: 0 },
    { x: size - FINDER_SIZE, y: 0 },
    { x: 0, y: size - FINDER_SIZE },
  ].map(origin => ({ ...origin, width: FINDER_SIZE, height: FINDER_SIZE }));

  const logo = getLogoLayout(size);
  const reserved = [...finders, logo.zone];

  const isReserved = (x: number, y: number) =>
    reserved.some(zone => inZone(zone, x, y));

  /** Dark module that we draw as part of the flowing body. */
  const isDark = (x: number, y: number) =>
    x >= 0 &&
    y >= 0 &&
    x < size &&
    y < size &&
    !isReserved(x, y) &&
    modules.get(y, x) === 1;

  const r = RADIUS;
  const rr = n(r);
  let body = "";

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const left = isDark(x - 1, y);
      const right = isDark(x + 1, y);
      const top = isDark(x, y - 1);
      const bottom = isDark(x, y + 1);

      if (isDark(x, y)) {
        // A corner is rounded only where the module is exposed on both of
        // its sides; where it touches a neighbour the edge stays straight,
        // which is what makes runs of modules read as one continuous shape.
        const tl = !left && !top;
        const tr = !right && !top;
        const br = !right && !bottom;
        const bl = !left && !bottom;

        body +=
          `M${n(x + (tl ? r : 0))},${n(y)}` +
          `H${n(x + 1 - (tr ? r : 0))}` +
          (tr ? `a${rr},${rr} 0 0 1 ${rr},${rr}` : "") +
          `V${n(y + 1 - (br ? r : 0))}` +
          (br ? `a${rr},${rr} 0 0 1 -${rr},${rr}` : "") +
          `H${n(x + (bl ? r : 0))}` +
          (bl ? `a${rr},${rr} 0 0 1 -${rr},-${rr}` : "") +
          `V${n(y + (tl ? r : 0))}` +
          (tl ? `a${rr},${rr} 0 0 1 ${rr},-${rr}` : "") +
          "Z";
        continue;
      }

      if (isReserved(x, y)) continue;

      // A light module sitting in an inside corner of the dark shape gets
      // that corner filled in with a fillet, so inner corners are as soft as
      // outer ones. Drawn clockwise, like the modules, so everything unions
      // under the default nonzero fill rule.
      if (left && top && isDark(x - 1, y - 1)) {
        body += `M${n(x)},${n(y)}h${rr}a${rr},${rr} 0 0 0 -${rr},${rr}Z`;
      }
      if (right && top && isDark(x + 1, y - 1)) {
        body += `M${n(x + 1)},${n(y)}v${rr}a${rr},${rr} 0 0 0 -${rr},-${rr}Z`;
      }
      if (right && bottom && isDark(x + 1, y + 1)) {
        body += `M${n(x + 1)},${n(y + 1)}h-${rr}a${rr},${rr} 0 0 0 ${rr},-${rr}Z`;
      }
      if (left && bottom && isDark(x - 1, y + 1)) {
        body += `M${n(x)},${n(y + 1)}v-${rr}a${rr},${rr} 0 0 0 ${rr},${rr}Z`;
      }
    }
  }

  // Eyes: a rounded ring with a rounded pupil. The 1:1:3:1:1 dark/light
  // proportions scanners look for are kept exactly; only the corners change.
  const eyes = finders
    .map(
      ({ x, y }) =>
        roundedRect(x, y, 7, 2.2) +
        roundedRect(x + 1, y + 1, 5, 1.4) +
        roundedRect(x + 2, y + 2, 3, 1)
    )
    .join("");

  const logoPaths = ENDEMIT_LOGO_PATHS.map(d => `<path d="${d}"/>`).join("");

  const total = size + 2 * QUIET_ZONE;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" ` +
    `width="${OUTPUT_SIZE}" height="${OUTPUT_SIZE}">` +
    `<rect width="${total}" height="${total}" fill="${LIGHT}"/>` +
    `<g fill="${DARK}" transform="translate(${QUIET_ZONE},${QUIET_ZONE})">` +
    `<path d="${body}"/>` +
    `<path fill-rule="evenodd" d="${eyes}"/>` +
    `<g transform="translate(${n(logo.logoX)},${n(logo.logoY)}) scale(${logo.scale.toFixed(6)})">` +
    logoPaths +
    `</g></g></svg>`
  );
}
