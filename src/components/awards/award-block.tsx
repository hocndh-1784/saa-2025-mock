import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Fragment } from "react";

import { DiamondIcon, LicenseIcon, TargetIcon } from "../shared/placeholder-icons";
import { awardImageSrc, type AwardDetail } from "./award-details";

export type AwardBlockProps = {
  award: AwardDetail;
  /** The frame swaps the picture from one side to the other on every second award. */
  pictureOnRight: boolean;
};

const labelStyle = "text-(length:--saa-type-24-size) leading-(--saa-type-24-line) text-(--saa-color-text-primary-1)";
const figureStyle = "text-(length:--saa-type-36-size) leading-(--saa-type-36-line)";
const noteStyle = "text-(length:--saa-type-14-size) leading-(--saa-type-14-line) tracking-(--saa-type-14-tracking)";
const dividerStyle = "h-px w-full border-0 bg-(--saa-color-divider)";

export async function AwardBlock({ award, pictureOnRight }: AwardBlockProps) {
  const t = await getTranslations("awards");
  const titleId = `${award.slug}-title`;
  const descriptionKey = `descriptions.${award.slug}`;

  return (
    <section id={award.slug} aria-labelledby={titleId} className="flex scroll-mt-44 flex-col gap-20 lg:scroll-mt-26">
      <div className={`flex flex-col gap-10 ${pictureOnRight ? "md:flex-row-reverse" : "md:flex-row"}`}>
        <Image
          src={awardImageSrc(award.slug)}
          alt=""
          width={336}
          height={336}
          unoptimized
          className="aspect-square h-auto w-full max-w-(--saa-size-award-thumb) shrink-0 self-start rounded-(--saa-radius-24) border border-(--saa-color-text-primary-1) shadow-(--saa-shadow-award-thumb) md:w-60 xl:w-(--saa-size-award-thumb)"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-8">
          <h2 id={titleId} className={`flex items-center gap-4 ${labelStyle}`}>
            <TargetIcon className="shrink-0" />
            {award.name}
          </h2>
          {t.has(descriptionKey) ? (
            <p className="text-justify text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-body)">
              {t(descriptionKey)}
            </p>
          ) : null}
          <hr className={dividerStyle} />
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <DiamondIcon />
            <span className={labelStyle}>{t("quantityLabel")}</span>
            <span className={figureStyle}>{award.quantity}</span>
            <span className={noteStyle}>{t(`units.${award.unit}`)}</span>
          </p>
          <hr className={dividerStyle} />
          {award.prizes.map((prize, index) => (
            <Fragment key={prize.audience}>
              {index > 0 ? (
                <div className="flex items-center gap-2">
                  <p className={`${noteStyle} text-(--saa-color-text-secondary-2)`}>{t("or")}</p>
                  <hr className={`${dividerStyle} flex-1`} />
                </div>
              ) : null}
              <div className="flex flex-col gap-4">
                <p className="flex items-center gap-4">
                  <LicenseIcon className="shrink-0" />
                  <span className={labelStyle}>{t("prizeLabel")}</span>
                </p>
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className={figureStyle}>{prize.amount}</span>
                  <span className={noteStyle}>{t(`prizeNotes.${prize.audience}`)}</span>
                </p>
              </div>
            </Fragment>
          ))}
        </div>
      </div>
      <hr className={dividerStyle} />
    </section>
  );
}
