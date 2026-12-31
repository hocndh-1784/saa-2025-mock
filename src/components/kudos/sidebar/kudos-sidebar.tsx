import { getTranslations } from "next-intl/server";

import { SecretBoxModalHost } from "@/components/secret-box/secret-box-modal-host";
import { getLatestPrizeRecipients, getLatestStarLevelChanges } from "@/features/kudos/reference-list-queries";
import { getMyStats } from "@/features/profile/my-stats-query";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";

import { MyStatsPanel } from "./my-stats-panel";
import { PrizeRecipientList } from "./prize-recipient-list";
import { sidebarBodyTextStyle, sidebarPanelStyle } from "./sidebar-panel-style";
import { StarLevelChangeList } from "./star-level-change-list";

const stickyFromDesktop =
  "lg:sticky lg:top-[calc(var(--saa-size-header-height)+24px)] lg:max-h-[calc(100dvh-var(--saa-size-header-height)-48px)] lg:self-start lg:overflow-y-auto";

export async function KudosSidebar() {
  const client = await createSupabaseServerClient();
  const [stats, prizes, starChanges, t, errors] = await Promise.all([
    getMyStats(client),
    getLatestPrizeRecipients(client),
    getLatestStarLevelChanges(client),
    getTranslations("kudosSidebar"),
    getTranslations("errors"),
  ]);
  const unavailable = errors("unexpected");

  return (
    <aside aria-label={t("label")} className={`flex w-full min-w-0 flex-col gap-6 ${stickyFromDesktop}`}>
      {stats.ok ? (
        <>
          <MyStatsPanel
            stats={stats.data}
            labels={{
              kudosReceived: t("stats.kudosReceived"),
              kudosSent: t("stats.kudosSent"),
              heartsReceived: t("stats.heartsReceived"),
              boxesOpened: t("stats.boxesOpened"),
              boxesUnopened: t("stats.boxesUnopened"),
              openGift: t("stats.openGift"),
            }}
          />
          <SecretBoxModalHost boxesUnopened={stats.data.boxesUnopened} />
        </>
      ) : (
        <p className={`${sidebarPanelStyle} p-6 text-center ${sidebarBodyTextStyle}`}>{unavailable}</p>
      )}
      <PrizeRecipientList
        title={t("giftListTitle")}
        emptyText={prizes.ok ? t("empty") : unavailable}
        recipients={prizes.ok ? prizes.data : []}
      />
      <StarLevelChangeList
        title={t("starListTitle")}
        emptyText={starChanges.ok ? t("empty") : unavailable}
        changes={starChanges.ok ? starChanges.data : []}
        starSentences={[t("starLevels.level1"), t("starLevels.level2"), t("starLevels.level3")]}
      />
    </aside>
  );
}
