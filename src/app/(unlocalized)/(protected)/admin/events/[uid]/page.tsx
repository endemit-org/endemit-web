import {
  fetchEventFromCmsByUid,
  fetchEventFromCmsById,
} from "@/domain/cms/operations/fetchEventFromCms";
import { notFound, redirect } from "next/navigation";
import { getTicketsForEvent } from "@/domain/ticket/operations/getTicketsForEvent";
import { fetchTicketStatsForEvent } from "@/domain/ticket/actions/fetchTicketStatsAction";
import {
  formatEventDateAndTime,
  formatPrice,
  formatDecimalPrice,
} from "@/lib/util/formatting";
import ImageWithFallback from "@/app/_components/content/ImageWithFallback";
import EventTicketsDisplay from "@/app/_components/admin/EventTicketsDisplay";
import { TicketGoalBar } from "@/app/_components/admin/TicketGoalBar";
import { serializeTicket } from "@/domain/ticket/util";
import Link from "next/link";
import { getCurrentUser } from "@/lib/services/auth";
import { PERMISSIONS } from "@/domain/auth/config/permissions.config";
import { isEventCompleted } from "@/domain/event/businessLogic";
import { getTranslations } from "next-intl/server";
import { PUBLIC_BASE_WEB_URL } from "@/lib/services/env/public";
import EndemitQrButton from "@/app/_components/admin/EndemitQrButton";

export const revalidate = 60;

async function getEvent(uidOrId: string) {
  // Try by uid first, then by id
  const eventByUid = await fetchEventFromCmsByUid(uidOrId);
  if (eventByUid) return eventByUid;
  return await fetchEventFromCmsById(uidOrId);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ uid: string }>;
}) {
  const { uid } = await params;
  const event = await getEvent(uid);

  if (!event) {
    notFound();
  }

  return {
    title: `${event.name}  •  Events  •  Admin`,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function AdminEventPage({
  params,
}: {
  params: Promise<{ uid: string }>;
}) {
  const user = await getCurrentUser();

  // Permission check - must have EVENTS_READ to view this page
  if (!user?.permissions.includes(PERMISSIONS.EVENTS_READ)) {
    redirect("/admin");
  }

  const { uid } = await params;
  const event = await getEvent(uid);

  if (!event) {
    notFound();
  }

  const [initialTickets, stats] = await Promise.all([
    getTicketsForEvent(event.id),
    fetchTicketStatsForEvent(event.id),
  ]);

  const serializedTickets = initialTickets.map(ticket =>
    serializeTicket(ticket)
  );

  const canCreateTickets =
    user.permissions.includes(PERMISSIONS.TICKETS_CREATE) &&
    !isEventCompleted(event);

  const t = await getTranslations("admin.events");

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/admin/events"
          className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1 mb-4"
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
              d="M15 19l-7-7 7-7"
            />
          </svg>
          {t("backToEvents")}
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex gap-6 items-start">
          <ImageWithFallback
            src={event.coverImage?.src}
            alt={event.coverImage?.alt ?? ""}
            placeholder={event.coverImage?.placeholder}
            width={200}
            height={200}
            className="aspect-square object-cover rounded-lg w-32 h-32"
          />
          <div className="flex-1">
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-2xl font-bold text-gray-900">{event.name}</h1>
              {/* No locale prefix: the Slovenian default, and the site's own
                  locale detection sends other visitors on to /en. */}
              <EndemitQrButton
                url={`${PUBLIC_BASE_WEB_URL}/events/${event.uid}`}
                fileName={`endemit-qr-event-${event.uid}`}
                subject={event.name}
                className="flex-shrink-0"
              />
            </div>
            {event.date_start && (
              <p className="text-gray-600 mt-1">
                {formatEventDateAndTime(event.date_start)}
              </p>
            )}
            {event.venue && <p className="text-gray-500">{event.venue.name}</p>}
            {event.artists.length > 0 && (
              <p className="text-gray-400 text-sm mt-2 uppercase">
                {event.artists.map(a => a.name).join(" • ")}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-3 text-sm">
              <div>
                <span className="font-bold text-gray-900">{stats.sold}</span>
                <span className="text-gray-500 ml-1">
                  {t("statLabels.sold")}
                </span>
              </div>
              <div>
                <span className="font-bold text-green-600">
                  {formatPrice(stats.revenue)}
                </span>
              </div>
              {stats.sold > 0 && (
                <div>
                  <span className="font-bold text-gray-900">
                    {formatDecimalPrice(stats.revenue / stats.sold)}
                  </span>
                  <span className="text-gray-500 ml-1">
                    {t("avgTicketPrice")}
                  </span>
                </div>
              )}
            </div>

            {event.ticketGoal != null && event.ticketGoal > 0 && (
              <TicketGoalBar
                sold={stats.sold}
                goal={event.ticketGoal}
                isCompleted={isEventCompleted(event)}
                className="mt-3 max-w-md"
              />
            )}
          </div>
        </div>
      </div>

      <EventTicketsDisplay
        eventId={event.id}
        eventName={event.name}
        initialTickets={serializedTickets}
        shouldAutoRefresh={true}
        refreshInterval={30}
        canCreateTickets={canCreateTickets}
      />
    </div>
  );
}
