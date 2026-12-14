"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import clsx from "clsx";
import { renderEndemitQrSvg } from "@/app/_components/qr/renderEndemitQrSvg";

interface EndemitQrButtonProps {
  /** The address the code opens when scanned. */
  url: string;
  /** Name of the saved file, without the extension. */
  fileName: string;
  /** Shown above the code so it is clear which item it belongs to. */
  subject?: string;
  className?: string;
}

/**
 * "QR code" button that opens a preview of the styled Endemit QR code for
 * `url`, with an SVG download.
 *
 * The code encodes the page address directly — it is not routed through a
 * /go/ short link — so nothing is stored, and the code is drawn in the
 * browser only once the dialog is opened.
 */
export default function EndemitQrButton({
  url,
  fileName,
  subject,
  className,
}: EndemitQrButtonProps) {
  const t = useTranslations("admin.qr");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={clsx(
          "inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50",
          className
        )}
      >
        <svg
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
          />
        </svg>
        {t("action")}
      </button>

      {isOpen && (
        <EndemitQrModal
          url={url}
          fileName={fileName}
          subject={subject}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

function EndemitQrModal({
  url,
  fileName,
  subject,
  onClose,
}: Omit<EndemitQrButtonProps, "className"> & { onClose: () => void }) {
  const t = useTranslations("admin.qr");

  // Rendering only fails for an address too long to fit in a QR code.
  const svg = useMemo(() => {
    try {
      return renderEndemitQrSvg(url);
    } catch {
      return null;
    }
  }, [url]);

  // Escape closes, matching the other admin dialogs.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const downloadSvg = () => {
    if (!svg) return;
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `${fileName}.svg`;
    anchor.click();
    URL.revokeObjectURL(objectUrl);
  };

  return (
    // light-scheme + an explicit text color are set here as well as on the
    // admin layout, so the dialog cannot end up white-on-white if it is ever
    // portaled out of the admin surface.
    <div
      className="light-scheme fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 text-gray-900"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("title")}
        className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl"
        onClick={event => event.stopPropagation()}
      >
        <h2 className="text-lg font-semibold text-gray-900">{t("title")}</h2>
        {subject && <p className="mt-1 text-sm text-gray-700">{subject}</p>}
        <p className="mt-1 break-all text-sm text-gray-500">{url}</p>

        <div className="my-5 flex justify-center">
          {svg ? (
            <div
              className="h-64 w-64 [&>svg]:h-full [&>svg]:w-full"
              // The markup is built by renderEndemitQrSvg from the module
              // matrix and the logo paths; the URL is encoded into modules
              // and never written into the markup as text.
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          ) : (
            <p className="text-sm text-red-600">{t("failed")}</p>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={downloadSvg}
            disabled={!svg}
            className="flex-1 rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {t("download")}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            {t("close")}
          </button>
        </div>
      </div>
    </div>
  );
}
