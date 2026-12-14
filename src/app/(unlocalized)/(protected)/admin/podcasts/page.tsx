import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/lib/services/auth";
import { PERMISSIONS } from "@/domain/auth/config/permissions.config";
import { fetchPodcastsFromCms } from "@/domain/cms/operations/fetchPodcastsFromCms";
import { PUBLIC_BASE_WEB_URL } from "@/lib/services/env/public";
import { formatDate } from "@/lib/util/formatting";
import ImageWithFallback from "@/app/_components/content/ImageWithFallback";
import EndemitQrButton from "@/app/_components/admin/EndemitQrButton";
import type { AppLocale } from "@/i18n/routing";

export const metadata: Metadata = {
  title: "Podcasts  •  Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPodcastsPage() {
  const currentUser = await getCurrentUser();

  if (!currentUser?.permissions.includes(PERMISSIONS.CMS_READ)) {
    redirect("/admin");
  }

  const locale = (await getLocale()) as AppLocale;
  const t = await getTranslations("admin.podcasts");

  // Unpublished episodes are listed too: a QR code usually has to go to print
  // before the episode it points at is live.
  const episodes =
    (await fetchPodcastsFromCms({ includeUnpublished: true, locale })) ?? [];
  const publishedCount = episodes.filter(episode => episode.published).length;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t("title")}</h1>
        <p className="mt-1 text-sm text-gray-500">{t("subtitle")}</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 sm:max-w-md">
        <div className="rounded-lg border border-gray-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-gray-500">
            {t("statEpisodes")}
          </p>
          <p className="text-xl font-semibold text-gray-900">
            {episodes.length}
          </p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-gray-500">
            {t("statPublished")}
          </p>
          <p className="text-xl font-semibold text-gray-900">
            {publishedCount}
          </p>
        </div>
      </div>

      {episodes.length === 0 ? (
        <div className="rounded-lg bg-white p-8 text-center text-gray-500 shadow">
          {t("empty")}
        </div>
      ) : (
        <div className="divide-y divide-gray-200 overflow-hidden rounded-lg bg-white shadow">
          {episodes.map(episode => {
            // The base URL comes from the environment, and the address has no
            // locale prefix: that is the Slovenian default, and the site's own
            // locale detection sends other visitors on to /en.
            const url = `${PUBLIC_BASE_WEB_URL}/music/emit/${episode.uid}`;
            const image = episode.tile ?? episode.cover;
            const label = [episode.number, episode.name]
              .filter(Boolean)
              .join(" · ");

            return (
              <div key={episode.id} className="flex items-center gap-4 p-4">
                <ImageWithFallback
                  src={image?.src}
                  alt={image?.alt ?? ""}
                  placeholder={image?.placeholder}
                  width={80}
                  height={80}
                  className="aspect-square h-14 w-14 flex-shrink-0 rounded-lg object-cover sm:h-16 sm:w-16"
                />

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-semibold text-gray-900">
                    {label || episode.uid}
                  </h3>
                  <p className="truncate text-sm text-gray-500">
                    {[
                      episode.artist?.name,
                      episode.date ? formatDate(episode.date, locale) : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span
                      className={
                        episode.published
                          ? "rounded-full bg-green-100 px-2 py-0.5 font-medium text-green-800"
                          : "rounded-full bg-gray-100 px-2 py-0.5 font-medium text-gray-600"
                      }
                    >
                      {episode.published
                        ? t("statusPublished")
                        : t("statusDraft")}
                    </span>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800"
                    >
                      {t("actionOpen")}
                    </a>
                  </div>
                </div>

                <EndemitQrButton
                  url={url}
                  fileName={`endemit-qr-emit-${episode.uid}`}
                  subject={label || episode.uid}
                  className="flex-shrink-0"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
