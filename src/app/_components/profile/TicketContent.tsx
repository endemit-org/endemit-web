"use client";

import { useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { useRealtimeChannel } from "@/app/_hooks/useRealtimeChannel";
import ProfileTicketQrCode from "./ProfileTicketQrCode";
import ProfileTicketDownloadButton from "./ProfileTicketDownloadButton";
import LiveTicketIndicator from "./LiveTicketIndicator";
import AddToWalletButton from "@/app/_components/ticket/AddToWalletButton";
import { useWalletPassLabels } from "@/app/_hooks/useWalletPassLabels";
import { PUBLIC_BASE_WEB_URL } from "@/lib/services/env/public";
import { logTicketDownloadAction } from "@/domain/ticket/actions/logTicketDownloadAction";
import AnimatedSuccessIcon from "@/app/_components/icon/AnimatedSuccessIcon";
import ClientDate from "@/app/_components/ui/ClientDate";
import { formatPrice } from "@/lib/util/formatting";
import { updateTicketHolderNameAction } from "@/domain/ticket/actions/updateTicketHolderNameAction";

const statusColors: Record<string, string> = {
  VALIDATED: "bg-emerald-500/20 text-emerald-400",
  PENDING: "bg-emerald-500/20 text-emerald-400",
  SCANNED: "bg-blue-500/20 text-blue-400",
  CANCELLED: "bg-red-500/20 text-red-400",
  BANNED: "bg-red-500/20 text-red-400",
  REFUND_REQUESTED: "bg-orange-500/20 text-orange-400",
  REFUNDED: "bg-gray-500/20 text-gray-400",
};

const statusLabelKeys: Record<string, string> = {
  VALIDATED: "status.ticket.readyToScan",
  PENDING: "status.ticket.readyToScan",
  SCANNED: "status.ticket.used",
  CANCELLED: "status.ticket.cancelled",
  BANNED: "status.ticket.banned",
  REFUND_REQUESTED: "status.ticket.refundRequested",
  REFUNDED: "status.ticket.refunded",
};

interface TicketContentProps {
  ticket: {
    shortId: string;
    ticketHash: string;
    eventName: string;
    ticketHolderName: string;
    ticketPayerEmail: string;
    price: string | number;
    status: string;
    scanCount: number;
    qrCode: string;
    isGuestList: boolean;
    /** What the ticket admits (whole weekend, one evening) and its colours; null for ordinary tickets. */
    kind?: { label: string; background: string; text: string; accent: string } | null;
  };
  event: {
    uid: string;
    name: string;
    date_start: Date | null;
    venue: { name: string } | null;
    promoImage: { src: string; alt: string | null } | null;
  } | null;
  initialScannedAt: string | null;
  formattedEventDate: string | null;
  isEventPassed?: boolean;
}

export default function TicketContent({
  ticket,
  event,
  initialScannedAt,
  formattedEventDate,
  isEventPassed = false,
}: TicketContentProps) {
  const t = useTranslations("profile");
  const walletPassLabels = useWalletPassLabels();
  const [status, setStatus] = useState(ticket.status);
  const [scannedAt, setScannedAt] = useState<string | null>(initialScannedAt);
  const [justScanned, setJustScanned] = useState(false);

  // Holder name editing state
  const [holderName, setHolderName] = useState(ticket.ticketHolderName);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(ticket.ticketHolderName);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Shown wherever the holder presents the ticket, so the door can tell a
  // one-evening ticket from a weekend one before scanning.
  const kindBand = ticket.kind ? (
    <div
      className="w-full rounded-md border-2 px-3 py-2 text-center text-2xl font-bold tracking-[0.18em]"
      style={{
        backgroundColor: ticket.kind.background,
        color: ticket.kind.text,
        borderColor: ticket.kind.accent,
      }}
    >
      {ticket.kind.label}
    </div>
  ) : null;

  const hasUsableStatus = status === "VALIDATED" || status === "PENDING";
  const isUsable = hasUsableStatus && !isEventPassed;

  const handleScanEvent = useCallback(
    (payload: {
      ticketId: string;
      shortId: string;
      status: string;
      scannedAt: string;
    }) => {
      if (payload.shortId === ticket.shortId) {
        setStatus(payload.status);
        setScannedAt(payload.scannedAt);
        setJustScanned(true);
        setTimeout(() => setJustScanned(false), 5000);
      }
    },
    [ticket.shortId]
  );

  useRealtimeChannel({
    channelName: `ticket:${ticket.shortId}`,
    event: "ticket_scanned",
    onMessage: handleScanEvent,
  });

  const handleSaveName = async () => {
    const trimmedName = editedName.trim();
    if (!trimmedName || trimmedName === holderName) {
      setIsEditingName(false);
      setEditedName(holderName);
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    const result = await updateTicketHolderNameAction(
      ticket.shortId,
      trimmedName
    );

    setIsSaving(false);

    if (result.success && result.newName) {
      setHolderName(result.newName);
      setEditedName(result.newName);
      setIsEditingName(false);
    } else {
      setSaveError(result.error || t("tickets.saveFailed"));
    }
  };

  const handleCancelEdit = () => {
    setIsEditingName(false);
    setEditedName(holderName);
    setSaveError(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSaveName();
    } else if (e.key === "Escape") {
      handleCancelEdit();
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      {/* Event Passed Banner */}
      {isEventPassed && hasUsableStatus && (
        <div className="mb-4 p-4 rounded-lg bg-amber-900/30 border border-amber-600/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0">
              <svg
                className="w-5 h-5 text-amber-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div>
              <p className="text-amber-300 font-medium">
                {t("tickets.eventEnded")}
              </p>
              <p className="text-amber-400/70 text-sm">
                {t("tickets.notUsedAtEvent")}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* QR Code Section */}
      <div
        className={` rounded-lg p-6 mb-6 transition-all duration-500 relative overflow-hidden ${
          justScanned ? "ring-2 ring-blue-500 ring-opacity-50" : ""
        } ${ticket.isGuestList ? "bg-purple-900" : "bg-neutral-900"}`}
      >
        {isUsable && (
          <div className="w-full h-full absolute object-fill overflow-hidden opacity-60 top-0 left-0 z-0 ">
            <video
              src={"/images/dancing_bck.webm"}
              loop={true}
              muted={true}
              autoPlay={true}
              playsInline={true}
              className={"w-full h-full object-cover"}
            />
          </div>
        )}
        {kindBand && <div className="relative z-10 mb-5">{kindBand}</div>}
        <div className="text-center mb-6 relative z-10">
          <h1 className="text-2xl font-bold text-neutral-100 mb-2">
            {event?.name || ticket.eventName}
          </h1>
          <h2 className="text-4xl font-semibold text-neutral-200 mb-1 tracking-widest">
            {ticket.shortId}
          </h2>
          {(formattedEventDate || event?.venue) && (
            <p className="text-sm text-neutral-400">
              {formattedEventDate}
              {formattedEventDate && event?.venue && " · "}
              {event?.venue?.name}
            </p>
          )}
        </div>
        {/* Status Badge */}
        <div className="flex justify-center gap-2 mb-6 relative z-10 ">
          <span
            className={`text-sm px-3 py-1 rounded-full transition-all ${
              justScanned ? "animate-pulse" : ""
            } ${statusColors[status] || "bg-gray-500/20 text-gray-400"}`}
          >
            {statusLabelKeys[status]
              ? t(statusLabelKeys[status] as Parameters<typeof t>[0])
              : status}
          </span>
          {ticket.isGuestList && (
            <span className="text-sm px-3 py-1 rounded-full bg-purple-500/20 text-purple-400">
              {t("status.guest")}
            </span>
          )}
        </div>
        {/* QR Code */}
        {isUsable ? (
          <div className="flex flex-col items-center relative z-10">
            {/* The code is always dark-on-white; the card around it carries
                the guest look. */}
            <div
              className={`w-full max-w-[400px] rounded-xl mb-4 ${ticket.isGuestList ? "p-3 bg-neutral-900 border border-purple-500/40" : "p-1 bg-white"}`}
            >
              <ProfileTicketQrCode
                qrData={ticket.qrCode}
                shortId={ticket.shortId}
                holderName={holderName}
                fullscreenFooter={
                  <>
                    {kindBand && (
                      <div className="w-full max-w-[400px]">{kindBand}</div>
                    )}
                    <LiveTicketIndicator
                      ticketHash={ticket.ticketHash}
                      className="text-neutral-600"
                    />
                  </>
                }
              />
            </div>
            <p className="text-xs text-neutral-200 text-center">
              {t("tickets.showQr")}
              <br />
              {t("tickets.tapToEnlarge")}
            </p>
            <LiveTicketIndicator ticketHash={ticket.ticketHash} />
          </div>
        ) : (
          <div className="text-center py-8">
            {status === "SCANNED" ? (
              <div
                className={`flex justify-center mb-4 ${justScanned ? "animate-bounce" : ""}`}
              >
                <AnimatedSuccessIcon
                  className="w-16 h-16"
                  color="#60a5fa"
                  strokeWidth={5}
                />
              </div>
            ) : (
              <div
                className={`w-16 h-16 mx-auto mb-4 bg-neutral-700 rounded-full flex items-center justify-center ${
                  justScanned ? "animate-bounce" : ""
                }`}
              >
                <svg
                  className="w-8 h-8 text-red-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
            )}
            <p className="text-neutral-400">
              {status === "SCANNED"
                ? t("tickets.alreadyUsed")
                : t("tickets.noLongerValid")}
            </p>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      {isUsable && (
        <div className="space-y-3 mb-6">
          <ProfileTicketDownloadButton
            shortId={ticket.shortId}
            holderName={holderName}
          />
          <AddToWalletButton
            passUrl={`${PUBLIC_BASE_WEB_URL}/api/v1/tickets/wallet-pass/${ticket.ticketHash}`}
            onDownload={() =>
              logTicketDownloadAction({
                ticketShortId: ticket.shortId,
                downloadType: "apple_wallet",
              })
            }
            labels={walletPassLabels}
          />
        </div>
      )}

      {/* Event Info */}
      {event && (
        <Link
          href={`/events/${event.uid}`}
          className="block bg-neutral-800 rounded-lg overflow-hidden mb-6 hover:bg-neutral-750 transition-colors group"
        >
          <div className="flex items-center gap-4 p-4">
            {event.promoImage?.src && (
              <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                <Image
                  src={event.promoImage.src}
                  alt={event.promoImage.alt || event.name}
                  width={64}
                  height={64}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-neutral-200 font-medium truncate group-hover:text-white transition-colors">
                {event.name}
              </p>
              <p className="text-sm text-neutral-400">
                {t("tickets.viewEventDetails")}
              </p>
            </div>
            <svg
              className="w-5 h-5 text-neutral-500 group-hover:text-neutral-300 transition-colors"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </div>
        </Link>
      )}

      {/* Ticket Details */}
      <div className="p-3 mb-6">
        <h3 className="text-lg font-semibold text-neutral-200 mb-4">
          {t("tickets.detailsHeading")}
        </h3>
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-neutral-400">{t("tickets.ticketId")}</span>
            <span className="text-neutral-200 font-mono">{ticket.shortId}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-neutral-400">{t("tickets.holderName")}</span>
            {isEditingName ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={editedName}
                  onChange={e => setEditedName(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="bg-neutral-700 text-neutral-200 px-2 py-1 rounded text-sm w-40 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  autoFocus
                  disabled={isSaving}
                />
                <button
                  onClick={handleSaveName}
                  disabled={isSaving}
                  className="text-emerald-400 hover:text-emerald-300 disabled:opacity-50"
                >
                  {isSaving ? (
                    <svg
                      className="w-4 h-4 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  )}
                </button>
                <button
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                  className="text-neutral-400 hover:text-neutral-300 disabled:opacity-50"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-neutral-200">{holderName}</span>
                {isUsable && (
                  <button
                    onClick={() => setIsEditingName(true)}
                    className="text-neutral-500 hover:text-neutral-300 transition-colors"
                    title={t("tickets.editHolderName")}
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                      />
                    </svg>
                  </button>
                )}
              </div>
            )}
          </div>
          {saveError && (
            <div className="text-red-400 text-xs text-right">{saveError}</div>
          )}
          <div className="flex justify-between">
            <span className="text-neutral-400">{t("tickets.email")}</span>
            <span className="text-neutral-200">{ticket.ticketPayerEmail}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-400">{t("tickets.price")}</span>
            <span className="text-neutral-200">
              {formatPrice(Number(ticket.price))}
            </span>
          </div>
          {scannedAt && (
            <div className="flex justify-between">
              <span className="text-neutral-400">{t("tickets.scannedAt")}</span>
              <ClientDate date={scannedAt} className="text-neutral-200" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
