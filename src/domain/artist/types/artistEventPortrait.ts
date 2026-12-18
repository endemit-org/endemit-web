import { CmsImage } from "@/domain/cms/types/common";

/**
 * One appearance of an artist at an event: the artwork the event made for
 * them (its "image override") or, failing that, the event promo image, with
 * enough of the event to caption it and link back.
 */
export type ArtistEventPortrait = {
  key: string;
  /** Null only for an event with neither artist artwork nor promo image. */
  image: CmsImage | null;
  /** False when `image` is the event promo image, not artist artwork. */
  isPortrait: boolean;
  width: number;
  height: number;
  eventName: string;
  link: string | null;
  dateStart: Date | null;
  dateEnd: Date | null;
  /** Set when the event billed the artist under another name (alias, b2b). */
  billedAs: string | null;
  stage: string | null;
};
