/**
 * Path data of the Endemit wordmark.
 *
 * Kept apart from the React component so that non-React output — the styled
 * QR code SVG, which is built as a string and saved to a file — draws the
 * very same logo instead of a copy that can drift from it.
 */
export const ENDEMIT_LOGO_VIEWBOX = { width: 256.03, height: 51.44 } as const;

export const ENDEMIT_LOGO_PATHS = [
  "M0,15.12h32.81v21.81H9.24v6.4h23.57v8.1H0V15.12ZM9.24,28.83h14.33v-5.54h-14.33v5.54Z",
  "M63.05,23.93h-12.89v27.45h-9.24V15.07h31.36v36.32h-9.24v-27.45Z",
  "M111.65,51.44h-32.81V15.12h23.57V0h9.24v51.44ZM88.08,42.65h14.33v-18.66h-14.33v18.66Z",
  "M120.07,15.12h32.81v21.81h-23.57v6.4h23.57v8.1h-32.81V15.12ZM129.31,28.83h14.33v-5.54h-14.33v5.54Z",
  "M182.76,23.99h-12.66v27.45h-9.24V15.12h52.47v36.32h-9.24v-27.45h-12.11v27.45h-9.24v-27.45Z",
  "M219.3.07h9.24v9.69h-9.24V.07ZM219.3,15.12h9.24v36.32h-9.24V15.12Z",
  "M234.84,15.12h4.08l.04-15.05h9.24l-.04,15.05h7.87v8.86h-7.87v18.66h7.87v8.79h-17.11v-27.45h-4.08v-8.86Z",
] as const;
