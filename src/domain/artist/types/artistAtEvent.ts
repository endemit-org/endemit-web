import { Artist } from "@/domain/artist/types/artist";

export type ArtistAtEvent = Artist & {
  start_time: Date | null;
  end_time: Date | null;
  duration: number;
  stage: string | null;
  soundcloudUrl: string | null;
  /** True when the event supplies its own artwork for this artist. */
  hasImageOverride: boolean;
  /** Intrinsic size of `image`, so mixed-ratio artwork can render uncropped. */
  imageDimensions: { width: number; height: number } | null;
};
