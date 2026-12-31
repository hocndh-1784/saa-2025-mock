import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { NavEntry } from "../shell/nav-entry";
import { ArrowUpRightIcon } from "./placeholder-icons";

/** The Sun* Kudos promotion shared by the homepage and the awards page. */
export async function KudosPromoBlock() {
  const t = await getTranslations("kudosBlock");

  return (
    <section className="relative isolate mx-auto flex min-h-[500px] w-full max-w-(--saa-size-kudos-block-width) items-center overflow-hidden rounded-(--saa-radius-16) bg-(--saa-color-kudos-block-bg) px-[clamp(24px,5.7vw,64px)] py-12">
      <Image
        src="/placeholders/kudos-banner.svg"
        alt=""
        width={1120}
        height={500}
        unoptimized
        className="absolute inset-y-0 right-0 -z-10 hidden h-full w-1/2 object-cover md:block"
      />
      <div className="flex max-w-[457px] flex-col items-start gap-8">
        <div className="flex flex-col gap-4">
          <p className="text-(length:--saa-type-24-size) leading-(--saa-type-24-line)">{t("caption")}</p>
          <h2 className="text-(length:--saa-type-57-size) leading-(--saa-type-57-line) tracking-(--saa-type-57-tracking) text-(--saa-color-text-primary-1)">
            {t("title")}
          </h2>
          <div className="text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-body)">
            <p>{t("highlight")}</p>
            <p className="text-justify">{t("body")}</p>
          </div>
        </div>
        <NavEntry
          destination="kudos-block-detail"
          className="flex items-center gap-1 rounded-(--saa-radius-4) py-4 text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-label) hover:text-(--saa-color-text-primary-1)"
        >
          {t("detail")}
          <ArrowUpRightIcon />
        </NavEntry>
      </div>
    </section>
  );
}
