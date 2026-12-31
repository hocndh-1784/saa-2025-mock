import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { BoardSectionHeading } from "@/components/kudos/board/board-section-heading";
import { HighlightSection } from "@/components/kudos/board/highlight-section";
import { KudoFeed } from "@/components/kudos/board/kudo-feed";
import { KudosBanner } from "@/components/kudos/board/kudos-banner";
import type { KudoCardLabels } from "@/components/kudos/card/kudo-card-view";
import { KudosSidebar } from "@/components/kudos/sidebar/kudos-sidebar";
import { SpotlightSection } from "@/components/kudos/spotlight/spotlight-section";
import { requireCurrentProfile } from "@/features/auth/get-current-profile";

import { loadKudosBoardData } from "./load-kudos-board-data";

type KudosBoardPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const allKudosTitleId = "all-kudos-title";

export default async function KudosBoardPage({ searchParams }: KudosBoardPageProps) {
  const profile = await requireCurrentProfile();
  const [query, t, tErrors, tStars] = await Promise.all([
    searchParams,
    getTranslations("kudos"),
    getTranslations("errors"),
    getTranslations("kudosSidebar.starLevels"),
  ]);
  const board = await loadKudosBoardData(query);

  const listLabels = { noKudos: t("noKudos"), loadError: tErrors("unexpected") };
  const cardLabels: KudoCardLabels = {
    anonymous: t("card.anonymous"),
    copyLink: t("card.copyLink"),
    viewDetail: t("card.viewDetail"),
    attachment: t("card.attachment"),
    starLevels: [tStars("level1"), tStars("level2"), tStars("level3")],
  };

  return (
    <div className="relative isolate">
      <Image
        src="/placeholders/key-visual-kudos.svg"
        alt=""
        width={1440}
        height={512}
        unoptimized
        className="absolute inset-x-0 top-0 -z-10 h-[512px] w-full object-cover"
      />
      <div className="absolute inset-x-0 top-0 -z-10 h-[512px] bg-[linear-gradient(25deg,#00101a_14.74%,rgba(0,19,32,0)_47.8%)]" />
      <div className="px-(--saa-space-page-gutter-fluid) pt-[184px] pb-(--saa-space-section-gap)">
        <div className="mx-auto flex w-full max-w-(--saa-size-content-width) flex-col gap-(--saa-space-section-gap)">
          <div className="flex flex-col gap-16">
            <KudosBanner title={t("bannerTitle")} logoLabel={t("logoLabel")} pillLabel={t("composePill")} />
            <HighlightSection
              cards={board.highlight}
              loadFailed={board.highlightFailed}
              filters={board.filters}
              hashtags={board.hashtags}
              departments={board.departments}
              viewerId={profile.id}
              labels={{
                ...listLabels,
                caption: t("sectionCaption"),
                title: t("highlightTitle"),
                hashtagFilter: t("hashtagFilter"),
                departmentFilter: t("departmentFilter"),
                previousCard: t("previousCard"),
                nextCard: t("nextCard"),
              }}
              cardLabels={cardLabels}
            />
          </div>
          <SpotlightSection />
          <div className="flex flex-col gap-10">
            <BoardSectionHeading titleId={allKudosTitleId} caption={t("sectionCaption")} title={t("allKudosTitle")} />
            <div className="grid grid-cols-1 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:gap-x-8 xl:grid-cols-[minmax(0,680fr)_minmax(0,422fr)] xl:gap-x-[50px]">
              <KudosSidebar />
              <section aria-labelledby={allKudosTitleId} className="min-w-0 lg:col-start-1 lg:row-start-1">
                <KudoFeed
                  firstPage={board.firstFeedPage}
                  loadFailed={board.feedFailed}
                  filters={board.filters}
                  viewerId={profile.id}
                  hashtags={board.hashtags}
                  labels={{
                    ...listLabels,
                    loadingMore: t("loadingMore"),
                    loadMoreFailed: tErrors("unexpected"),
                    retry: t("retry"),
                  }}
                  cardLabels={cardLabels}
                />
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
