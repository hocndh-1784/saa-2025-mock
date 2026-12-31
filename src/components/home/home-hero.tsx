import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { ArrowUpRightIcon } from "../shared/placeholder-icons";
import { NavEntry } from "../shell/nav-entry";
import { CountdownTiles } from "./countdown-tiles";

export type HomeHeroProps = {
  eventStartsAt: Date | null;
};

const labelStyle = "text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-label)";
const valueStyle = "text-(length:--saa-type-24-size) leading-(--saa-type-24-line) text-(--saa-color-text-primary-1)";

// The frame draws one of the two buttons in its hover state and the spec says
// both change the same way, so the filled look is the hover and focus state of both.
const heroButtonStyle =
  "flex h-15 items-center gap-2 rounded-(--saa-radius-8) border border-(--saa-color-border) bg-(--saa-color-button-secondary-bg) px-6 py-4 text-(length:--saa-type-22-size) leading-(--saa-type-22-line) whitespace-nowrap text-(--saa-color-text-primary-1) transition-colors hover:border-(--saa-color-button-primary-bg) hover:bg-(--saa-color-button-primary-bg) hover:text-(--saa-color-button-primary-text) focus-visible:bg-(--saa-color-button-primary-bg) focus-visible:text-(--saa-color-button-primary-text)";

export async function HomeHero({ eventStartsAt }: HomeHeroProps) {
  const t = await getTranslations("home");

  return (
    <section className="relative isolate px-(--saa-space-page-gutter-fluid) pt-[calc(var(--saa-size-header-height)+var(--saa-space-page-padding-y))] pb-(--saa-space-page-padding-y)">
      <Image src="/placeholders/key-visual-homepage.svg" alt="" fill unoptimized className="-z-10 object-cover" />
      <div className="mx-auto flex w-full max-w-(--saa-size-content-width-homepage) flex-col gap-10">
        <h1 className="text-(length:--saa-type-28-size) leading-(--saa-type-28-line) text-(--saa-color-text-primary-1) md:text-(length:--saa-type-57-size) md:leading-(--saa-type-57-line) md:tracking-(--saa-type-57-tracking)">
          ROOT FURTHER
        </h1>

        <div className="flex flex-col gap-4">
          <CountdownTiles startsAt={eventStartsAt} />
          <div className="flex flex-col gap-2">
            <dl className="flex flex-wrap gap-x-[60px] gap-y-2">
              <div className="flex flex-wrap items-center gap-x-1">
                <dt className={labelStyle}>{t("timeLabel")}</dt>
                <dd className={valueStyle}>{t("eventDate")}</dd>
              </div>
              <div className="flex flex-wrap items-center gap-x-1.5">
                <dt className={labelStyle}>{t("venueLabel")}</dt>
                <dd className={valueStyle}>{t("eventVenue")}</dd>
              </div>
            </dl>
            <p className="text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-body)">
              {t("livestream")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-10 gap-y-4">
          <NavEntry destination="about-awards" className={heroButtonStyle}>
            {t("aboutAwards")}
            <ArrowUpRightIcon />
          </NavEntry>
          <NavEntry destination="about-kudos" className={heroButtonStyle}>
            {t("aboutKudos")}
            <ArrowUpRightIcon />
          </NavEntry>
        </div>
      </div>
    </section>
  );
}
