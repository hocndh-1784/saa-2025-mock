import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { BoardSectionHeading } from "../board/board-section-heading";
import { SpotlightBoardLoader } from "./spotlight-board-loader";
import { SpotlightNotice } from "./spotlight-frame";

const titleId = "spotlight-board-title";

export async function SpotlightSection() {
  const t = await getTranslations("spotlight");

  return (
    <section aria-labelledby={titleId} className="flex w-full min-w-0 flex-col gap-16">
      <BoardSectionHeading titleId={titleId} caption={t("caption")} title={t("title")} />
      <Suspense fallback={<SpotlightNotice>{t("loading")}</SpotlightNotice>}>
        <SpotlightBoardLoader />
      </Suspense>
    </section>
  );
}
