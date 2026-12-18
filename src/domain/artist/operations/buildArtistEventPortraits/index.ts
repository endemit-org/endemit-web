import { Event } from "@/domain/event/types/event";
import { ArtistEventPortrait } from "@/domain/artist/types/artistEventPortrait";

const FALLBACK_SIZE = { width: 1000, height: 1250 };

/**
 * Collects the event-specific artwork of one artist across the given events,
 * newest first. Includes b2b slots the artist is attributed to. Events that
 * made no artwork for the artist are kept, represented by their promo image,
 * so the result covers every event passed in.
 */
export const buildArtistEventPortraits = (
  artist: { id: string; name: string },
  events: Event[]
): ArtistEventPortrait[] => {
  const seen = new Set<string>();
  const portraits: ArtistEventPortrait[] = [];

  for (const event of events) {
    const shouldShowLink =
      event.options.enabledLink || event.options.externalEventLink;
    const link = shouldShowLink
      ? (event.options.externalEventLink ?? `/events/${event.uid}`)
      : null;

    const base = {
      eventName: event.name,
      link,
      dateStart: event.date_start,
      dateEnd: event.date_end,
    };
    let eventHasPortrait = false;

    event.artists.forEach((slot, index) => {
      const isArtist =
        slot.id === artist.id ||
        Boolean(
          slot.isB2b && slot.b2bAttribution?.some(b => b.id === artist.id)
        );
      const src = slot.image?.src;

      if (!isArtist || !slot.hasImageOverride || !src || seen.has(src)) return;
      seen.add(src);
      eventHasPortrait = true;

      const size = slot.imageDimensions ?? FALLBACK_SIZE;
      const billedAs =
        slot.name && slot.name.toLowerCase() !== artist.name.toLowerCase()
          ? slot.name
          : null;

      portraits.push({
        ...base,
        key: `${event.id}-${index}`,
        image: slot.image!,
        width: size.width,
        height: size.height,
        isPortrait: true,
        billedAs,
        stage: slot.stage,
      });
    });

    // No artwork made for the artist here: the event still belongs in the
    // archive, shown by its own (square) promo image.
    if (!eventHasPortrait) {
      portraits.push({
        ...base,
        key: event.id,
        image: event.promoImage,
        width: 1,
        height: 1,
        isPortrait: false,
        billedAs: null,
        stage: null,
      });
    }
  }

  return portraits.sort(
    (a, b) => (b.dateStart?.getTime() ?? 0) - (a.dateStart?.getTime() ?? 0)
  );
};
