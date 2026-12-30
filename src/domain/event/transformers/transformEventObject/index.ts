import { Event } from "@/domain/event/types/event";

import {
  asLink,
  asText,
  isFilled,
  type KeyTextField,
  type RichTextField,
} from "@prismicio/client";
import { EventDocument } from "@/prismicio-types";
import { convertMinutesToMs } from "@/lib/util/converters";
import { getBlurDataURL } from "@/lib/util/util";
import { pickLocalized } from "@/domain/cms/pickLocalized";
import { mapPageTheme } from "@/domain/event/config/pageThemes";
import type { AppLocale } from "@/i18n/routing";

/**
 * Deliberately not `pickLocalized`: a blank locale falls back to the default
 * message in that same language, not to the English custom copy. Title and
 * details are taken together, so a custom title is never paired with default
 * details that may contradict it.
 */
const getSoldOutMessage = (
  data: EventDocument["data"],
  locale: AppLocale
): Event["tickets"]["soldOutMessage"] => {
  const fields = data as {
    sold_out_title?: KeyTextField;
    sold_out_title_sl?: KeyTextField;
    sold_out_details?: RichTextField;
    sold_out_details_sl?: RichTextField;
  };
  const rawTitle =
    locale === "sl" ? fields.sold_out_title_sl : fields.sold_out_title;
  const rawDetails =
    locale === "sl" ? fields.sold_out_details_sl : fields.sold_out_details;

  const title = rawTitle?.trim() || null;
  const details = isFilled.richText(rawDetails) ? rawDetails : null;

  return title || details ? { title, details } : null;
};

export const transformEventObject = async (
  event: EventDocument,
  ticketProductIds: string[],
  locale: AppLocale = "sl"
) => {
  const venueDoc = isFilled.contentRelationship(event.data.venue)
    ? event.data.venue
    : null;

  const artists = [];
  if (event.data.artists.length > 0) {
    for (const item of event.data.artists) {
      if (!isFilled.contentRelationship(item.artist)) continue;

      const artist = item.artist;
      // Broken relationship (unpublished/deleted artist doc) — skip instead of
      // emitting a null entry that crashes every consumer that maps artists.
      if (!artist || !artist.data) continue;

      const hasImageOverride = Boolean(item.image_override?.url);
      const imageDimensions =
        (hasImageOverride
          ? item.image_override.dimensions
          : artist.data.image?.dimensions) ?? null;

      const imageUrl =
        item.image_override && item.image_override.url
          ? item.image_override.url
          : artist.data.image.url;

      const imageAlt =
        item.image_override && item.image_override.url
          ? item.image_override.alt
          : artist.data.image.alt;

      artists.push({
        id: artist.id,
        uid: artist.uid,
        name: item.name_override ?? artist.data.name,
        description:
          pickLocalized(item, "description_override", locale).length > 0
            ? pickLocalized(item, "description_override", locale)
            : pickLocalized(artist.data, "description", locale)
              ? pickLocalized(artist.data, "description", locale)
              : null,
        image: {
          src: imageUrl,
          alt: imageAlt,
          placeholder: await getBlurDataURL(imageUrl!),
        },
        video: asLink(item.video_override) ?? asLink(artist.data.video),
        start_time: item.start_time ? new Date(item.start_time) : null,
        end_time:
          item.start_time && item.duration
            ? new Date(
                new Date(item.start_time).getTime() +
                  convertMinutesToMs(item.duration)
              )
            : null,
        duration: item.duration,
        stage: pickLocalized(item, "stage", locale),
        isB2b: artist.data.is_b2b,
        b2bAttribution: artist.data.is_b2b
          ? artist.data.b2b_attributed_to_artist
              .map(artist => {
                if (!isFilled.contentRelationship(artist.artist)) return;

                return {
                  name: artist.artist.data?.name,
                  id: artist.artist.id,
                  uid: artist.artist.uid,
                };
              })
              // Empty repeatable rows map to undefined — drop them.
              .filter(Boolean)
          : null,
        links: artist.data.links
          ? artist.data.links
              .map(link => ({
                type: link.type,
                url: asLink(link.link),
              }))
              // Empty repeatable entries in Prismic come through as null type/url.
              .filter(link => link.type && link.url)
          : [],
        soundcloudUrl:
          (item as { soundcloud_url?: string }).soundcloud_url || null,
        hasImageOverride,
        imageDimensions,
      });
    }
  }

  return {
    id: event.id,
    uid: event.uid,
    name: event.data.title,
    description: (() => {
      const d = pickLocalized(event.data, "description", locale);
      return d ? asText(d) : null;
    })(),
    credits: (() => {
      const credits = pickLocalized(
        event.data as { credits?: RichTextField },
        "credits",
        locale
      );
      return isFilled.richText(credits) ? credits : null;
    })(),
    coverImage: event.data.cover_image
      ? {
          src: event.data.cover_image.url,
          alt: event.data.cover_image.alt,
          placeholder: await getBlurDataURL(event.data.cover_image.url!),
        }
      : null,
    promoImage: event.data.promo_image
      ? {
          src: event.data.promo_image.url,
          alt: event.data.promo_image.alt,
          placeholder: await getBlurDataURL(event.data.promo_image.url!),
        }
      : null,
    video: asLink(event.data.video) ?? null,
    artAuthor: asLink(event.data.art_author)
      ? {
          text: event.data.art_author.text,
          link: asLink(event.data.art_author),
        }
      : null,
    slices: event.data.slices,

    venue:
      venueDoc && venueDoc.data
        ? {
            id: venueDoc.id,
            uid: venueDoc.uid,
            name: pickLocalized(venueDoc.data, "name", locale),
            address: venueDoc.data.address,
            description: pickLocalized(venueDoc.data, "description", locale),
            coordinates: venueDoc.data.coordinates,
            image: venueDoc.data.image
              ? {
                  src: venueDoc.data.image.url,
                  alt: venueDoc.data.image.alt,
                  placeholder: await getBlurDataURL(venueDoc.data.image.url!),
                }
              : null,
            logo: venueDoc.data.venue_logo
              ? {
                  src: venueDoc.data.venue_logo.url,
                  alt: venueDoc.data.venue_logo.alt,
                  placeholder: await getBlurDataURL(
                    venueDoc.data.venue_logo.url!
                  ),
                }
              : null,
            mapLocationUrl: asLink(venueDoc.data.map_location_url),
          }
        : null,
    colour: event.data.colour,
    options: {
      visibility: event.data.visibility,
      enabledLink: event.data.enable_link_to_full_page,
      enabledTicketScanning: event.data.allow_ticket_scanning,
      externalEventLink: event.data.external_event_link,
      showEventLineup: !event.data.hide_lineup,
      hideLineupSection:
        (event.data as { hide_lineup_section?: boolean }).hide_lineup_section ??
        false,
      showArtistTimes: event.data.show_artist_times ?? true,
    },
    tickets: {
      shouldSellTickets: !event.data.free_admission,
      available: ticketProductIds.length > 0,
      productIds: ticketProductIds,
      soldOutMessage: getSoldOutMessage(event.data, locale),
    },
    cashTicketPrice:
      (event.data as { cash_ticket_price?: number }).cash_ticket_price ?? null,
    ticketGoal: (event.data as { ticket_goal?: number }).ticket_goal ?? null,
    incognito: (event.data as { incognito?: boolean }).incognito ?? false,
    hasCashlessPayments:
      (event.data as { has_cashless_payments?: boolean })
        .has_cashless_payments ?? false,
    annotation: pickLocalized(event.data, "annotation", locale),
    type: event.data.event_type,
    theme: mapPageTheme(
      (event.data as { page_theme?: string | null }).page_theme
    ),
    date_start: event.data.date_start ? new Date(event.data.date_start) : null,
    date_end: event.data.date_end ? new Date(event.data.date_end) : null,
    event: asLink(event.data.video) ?? null,
    artists,
    updatedAt: new Date(event.last_publication_date),
    meta: {
      title: event.data.meta_title,
      description: event.data.meta_description,
      image: event.data.meta_image?.url || null,
    },
  } as Event;
};
