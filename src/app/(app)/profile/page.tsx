import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { BoardNotice } from "@/components/kudos/board/board-notice";
import { BoardSectionHeading } from "@/components/kudos/board/board-section-heading";
import { MyStatsPanel } from "@/components/kudos/sidebar/my-stats-panel";
import { MyKudoList } from "@/components/profile/my-kudo-list";
import { ProfileOwnerInfo } from "@/components/profile/profile-owner-info";
import { SentFilterButton } from "@/components/profile/sent-filter-button";
import { SecretBoxModalHost } from "@/components/secret-box/secret-box-modal-host";
import { requireCurrentProfile } from "@/features/auth/get-current-profile";
import { badgeNames } from "@/lib/badges/badge-catalog";

import { loadProfilePageData } from "./load-profile-page-data";

const kudosTitleId = "profile-kudos-title";

/** The own profile (screen 3FoIx6ALVb). It reads no search parameter, so it can show nobody else. */
export default async function ProfilePage() {
  const profile = await requireCurrentProfile();
  const [data, t, tKudos, tStats, tStars, tErrors] = await Promise.all([
    loadProfilePageData(),
    getTranslations("profile"),
    getTranslations("kudos"),
    getTranslations("kudosSidebar.stats"),
    getTranslations("kudosSidebar.starLevels"),
    getTranslations("errors"),
  ]);
  const { stats } = data;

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
      <div className="mx-auto flex w-full max-w-[712px] flex-col gap-(--saa-space-section-gap) px-4 pt-[184px] pb-(--saa-space-section-gap)">
        <div className="flex flex-col items-center gap-16">
          <ProfileOwnerInfo
            fullName={profile.fullName}
            avatarUrl={profile.avatarUrl}
            departmentCode={data.departmentCode}
            badges={{ title: t("badgesTitle"), badgeNames, collectedNames: data.collectedBadgeNames ?? [] }}
          />
          {data.collectedBadgeNames === null ? <BoardNotice text={tErrors("unexpected")} isError /> : null}
          {stats ? (
            <>
              <MyStatsPanel
                stats={stats}
                labels={{
                  kudosReceived: tStats("kudosReceived"),
                  kudosSent: tStats("kudosSent"),
                  heartsReceived: tStats("heartsReceived"),
                  boxesOpened: tStats("boxesOpened"),
                  boxesUnopened: tStats("boxesUnopened"),
                  openGift: t("openSecretBox"),
                }}
              />
              <SecretBoxModalHost boxesUnopened={stats.boxesUnopened} />
            </>
          ) : (
            <BoardNotice text={tErrors("unexpected")} isError />
          )}
        </div>
        <section aria-labelledby={kudosTitleId} className="flex min-w-0 flex-col gap-10">
          <BoardSectionHeading titleId={kudosTitleId} caption={t("sectionCaption")} title={t("sectionTitle")}>
            {stats ? <SentFilterButton label={t("sentFilter", { count: String(stats.kudosSent) })} /> : null}
          </BoardSectionHeading>
          <MyKudoList
            firstPage={data.firstPage}
            loadFailed={data.listFailed}
            viewerId={profile.id}
            hashtags={data.hashtags}
            labels={{
              noKudos: tKudos("noKudos"),
              loadError: tErrors("unexpected"),
              loadingMore: tKudos("loadingMore"),
              loadMoreFailed: tErrors("unexpected"),
              retry: tKudos("retry"),
            }}
            cardLabels={{
              anonymous: tKudos("card.anonymous"),
              copyLink: tKudos("card.copyLink"),
              viewDetail: tKudos("card.viewDetail"),
              attachment: tKudos("card.attachment"),
              hiddenChip: t("hiddenChip"),
              starLevels: [tStars("level1"), tStars("level2"), tStars("level3")],
            }}
          />
        </section>
      </div>
    </div>
  );
}
