import PageHeadline from "@/app/_components/ui/PageHeadline";
import InnerPage from "@/app/_components/ui/InnerPage";
import OuterPage from "@/app/_components/ui/OuterPage";
import { fetchArtistFromCms } from "@/domain/cms/operations/fetchArtistFromCms";
import { notFound } from "next/navigation";
import { fetchArtistsFromCms } from "@/domain/cms/operations/fetchArtistsFromCms";
import { fetchEventsForArtistFromCms } from "@/domain/cms/operations/fetchEventsForArtistFromCms";
import { fetchPodcastsForArtistFromCms } from "@/domain/cms/operations/fetchPodcastsForArtistFromCms";
import ArtistProfile from "@/app/_components/artist/ArtistProfile";
import Spacer from "@/app/_components/content/Spacer";
import EndemitSubscribe from "@/app/_components/newsletter/EndemitSubscribe";
import CardGrid from "@/app/_components/grid/CardGrid";
import PodcastCard from "@/app/_components/podcast/PodcastCard";
import EventMiniCard from "@/app/_components/event/EventMiniCard";
import { Metadata } from "next";
import { prismic } from "@/lib/services/prismic";
import ArtistSeoMicrodata from "@/app/_components/seo/ArtistSeoMicrodata";
import { getResizedPrismicImage } from "@/lib/util/util";
import ArtistList from "@/app/_components/artist/ArtistList";
import { buildOpenGraphImages, buildOpenGraphObject } from "@/lib/util/seo";
import SliceDisplay from "@/app/_components/content/SliceDisplay";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ArtistEventPortraits from "@/app/_components/artist/ArtistEventPortraits";
import { buildArtistEventPortraits } from "@/domain/artist/operations/buildArtistEventPortraits";

// Static until next deploy - no ISR
export const revalidate = false;

export async function generateStaticParams() {
  const artists = await fetchArtistsFromCms({});

  if (!artists || artists.length === 0) {
    return [];
  }

  return artists.map(artist => ({
    uid: artist.uid,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{
    locale: string;
    uid: string;
  }>;
}): Promise<Metadata> {
  const { locale, uid } = await params;
  const loc = locale === "en" ? "en" : "sl";
  const artist = await fetchArtistFromCms(uid, loc);

  if (!artist) {
    notFound();
  }

  const title = `${artist.meta.title ?? artist.name} • Artists`;
  const description =
    artist?.meta.description ?? prismic.asText(artist.description) ?? undefined;
  const images = buildOpenGraphImages({
    metaImage: artist.meta.image,
    fallbackImages: artist.image?.src ? [artist.image.src] : undefined,
  });

  return buildOpenGraphObject({
    title,
    description,
    images,
    type: "profile",
    locale: loc,
    path: `/artists/${uid}`,
  });
}

export default async function ArtistPage({
  params,
}: {
  params: Promise<{
    locale: string;
    uid: string;
  }>;
}) {
  const { locale, uid } = await params;
  setRequestLocale(locale as "sl" | "en");
  const t = await getTranslations("artists");
  const loc = locale === "en" ? "en" : "sl";
  const artist = await fetchArtistFromCms(uid, loc);

  if (!artist || artist.isB2b) {
    notFound();
  }

  const relatedEventsQuery = await fetchEventsForArtistFromCms(artist.id);
  const relatedPodcasts = await fetchPodcastsForArtistFromCms(artist.id, loc);
  const relatedArtistsQuery = await fetchArtistsFromCms({ locale: loc });
  const relatedArtists = relatedArtistsQuery
    ?.filter(a => a.id !== artist.id && a.showInArtistPage)
    .sort(() => Math.random() - 0.5)
    .slice(0, 4);
  const relatedEvents = relatedEventsQuery
    ? relatedEventsQuery.sort((a, b) => {
        if (!a.date_start || !b.date_start) return 0;
        return b.date_start.getTime() - a.date_start.getTime();
      })
    : null;

  // With artwork from two or more events the events move into the portrait
  // strip, which then lists every event; otherwise they stay in the grid.
  const eventPortraits = buildArtistEventPortraits(artist, relatedEvents ?? []);
  const showEventPortraits =
    eventPortraits.filter(portrait => portrait.isPortrait).length > 1;

  const showRelatedPodcasts = relatedPodcasts && relatedPodcasts?.length > 0;
  const showRelatedEvents =
    !showEventPortraits && relatedEvents && relatedEvents?.length > 0;

  return (
    <>
      <ArtistSeoMicrodata artist={artist} />
      <OuterPage>
        <PageHeadline
          title={artist.name}
          segments={[
            { label: "Endemit", path: "" },
            { label: t("breadcrumb"), path: "artists" },
            { label: artist.name, path: artist.uid },
          ]}
        />
        <ArtistProfile artist={artist} coverSrc={artist.image?.src} />
        <div
          className={
            "absolute top-80 h-[400px] blur-3xl -left-10 -right-10 bg-cover opacity-40 z-0 "
          }
          style={
            artist.image
              ? {
                  backgroundImage: `url('${getResizedPrismicImage(artist.image?.src, { width: 400, quality: 50 })}')`,
                }
              : {}
          }
        ></div>
        {showEventPortraits && (
          <ArtistEventPortraits name={artist.name} portraits={eventPortraits} />
        )}
        {artist.slices && artist.slices.length > 0 && (
          <>
            <Spacer size={"large"} />
            <SliceDisplay slices={artist.slices} locale={loc} />
          </>
        )}
        <Spacer size={"xlarge"} />
        {(showRelatedEvents || showRelatedPodcasts) && (
          <InnerPage>
            <h2 className={"text-3xl text-neutral-200"}>
              {t("appearsOn", { name: artist.name })}
            </h2>
            <CardGrid trimOrphans={true} className="max-sm:grid-cols-1 mt-8">
              {showRelatedPodcasts &&
                relatedPodcasts.map(podcast => (
                  <PodcastCard
                    date={podcast.date}
                    episodeNumber={podcast.number}
                    key={podcast.id}
                    image={podcast.tile}
                    name={podcast.name}
                    uid={podcast.uid}
                  />
                ))}
              {showRelatedEvents &&
                relatedEvents.map(event => {
                  const shouldShowLink =
                    event.options.enabledLink ||
                    event.options.externalEventLink;
                  const link =
                    event.options.externalEventLink ?? `/events/${event.uid}`;

                  return (
                    <EventMiniCard
                      location={event.venue?.name}
                      dateStart={event.date_start}
                      dateEnd={event.date_end}
                      key={event.id}
                      image={event.promoImage}
                      name={event.name}
                      link={shouldShowLink ? link : null}
                    />
                  );
                })}
            </CardGrid>
          </InnerPage>
        )}{" "}
        {relatedArtists && (
          <>
            <Spacer size={"small"} />
            <h2 className={"text-3xl text-neutral-200"}>{t("exploreOther")}</h2>
            <ArtistList artists={relatedArtists} />
          </>
        )}
        <Spacer size={"small"} />
        <EndemitSubscribe
          title={t("dontMissNextTime", { name: artist.name })}
          description={t("subscribePrompt")}
        />
      </OuterPage>
    </>
  );
}
