import { CmsImage, CmsMetaData } from "@/domain/cms/types/common";
import { ArtistAtEvent } from "@/domain/artist/types/artistAtEvent";
import { GeoPointField, RichTextField, SliceZone } from "@prismicio/client";

export enum EventVisibility {
  Visible = "Visible",
  Hidden = "Hidden",
}

export enum EventType {
  SingleDay = "Single day",
  Festival = "Festival",
  GuestAppearance = "Guest appearance",
}

/**
 * Per-event page theme (art direction). `General` is the default look and a
 * complete no-op. New themes are added as enum members + a registry entry in
 * src/domain/event/config/pageThemes.ts — no page code changes required.
 */
export enum EventPageTheme {
  General = "general",
  CrtGlitch = "crt",
}

export type VenueInEvent = {
  id: string;
  uid: string;
  name: string;
  description: RichTextField;
  coordinates: GeoPointField | null;
  address: string | null;
  mapLocationUrl: string;
  logo: CmsImage | null;
  image: CmsImage | null;
};

export type Event = {
  id: string;
  uid: string;
  name: string;
  description: string | null;
  /** Optional production credits, shown below the lineup. */
  credits: RichTextField | null;
  coverImage: CmsImage | null;
  promoImage: CmsImage | null;
  video: string | null;
  artAuthor: {
    text: string;
    link: string;
  } | null;
  venue: VenueInEvent | null;
  colour: string;
  options: {
    visibility: EventVisibility;
    enabledLink: boolean;
    enabledTicketScanning: boolean;
    externalEventLink?: string;
    showEventLineup: boolean;
    hideLineupSection: boolean;
    showArtistTimes: boolean;
  };
  tickets: {
    shouldSellTickets: boolean;
    available: boolean;
    productIds: string[];
    /**
     * Custom banner shown once every ticket is sold out. Null when the CMS has
     * no copy for the current locale — the default message is used instead.
     */
    soldOutMessage: {
      title: string | null;
      details: RichTextField | null;
    } | null;
  };
  cashTicketPrice: number | null;
  /** Admin-only sales target; sales may exceed it. */
  ticketGoal: number | null;
  hasCashlessPayments: boolean;
  /**
   * Members-only mode: all public ticket mentions (sidebar, badges, price
   * progress) are hidden on public pages. Existing tickets/scanning and the
   * event itself are unaffected.
   */
  incognito: boolean;
  annotation?: string;
  type: EventType;
  theme: EventPageTheme;
  date_start: Date | null;
  date_end: Date | null;
  event: string | null;
  artists: Array<ArtistAtEvent>;
  updatedAt: Date;
  meta: CmsMetaData;
  slices: SliceZone;
};
