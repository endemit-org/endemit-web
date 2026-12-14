import {
  ENDEMIT_LOGO_PATHS,
  ENDEMIT_LOGO_VIEWBOX,
} from "@/app/_components/icon/endemitLogoPaths";

export default function EndemitLogo() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${ENDEMIT_LOGO_VIEWBOX.width} ${ENDEMIT_LOGO_VIEWBOX.height}`}
    >
      {ENDEMIT_LOGO_PATHS.map(d => (
        <path key={d} d={d} fill="currentColor" />
      ))}
    </svg>
  );
}
