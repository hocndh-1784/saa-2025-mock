import Image from "next/image";

import { badgeImageSrc, badgeNamesInRulesOrder } from "../../lib/badges/badge-catalog";
import type { RulesCopy } from "./rules-copy";

const headingStyle =
  "text-(length:--saa-type-22-size) leading-(--saa-type-22-line) text-(--saa-color-text-primary-1)";
const paragraphStyle =
  "text-justify text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-body)";

/** The three sections of the rules: the hero levels of a receiver, the badges of a sender, the national Kudos. */
export function RulesPanelBody({ copy }: { copy: RulesCopy }) {
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <h3 className={headingStyle}>{copy.receiverHeading}</h3>
        <p className={paragraphStyle}>{copy.receiverBody}</p>
        <ul className="flex flex-col gap-4">
          {copy.heroLevels.map((level) => (
            <li key={level.name} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-body)">
                <span className="inline-flex h-[22px] w-[126px] shrink-0 items-center justify-center rounded-(--saa-radius-100) border-[0.5px] border-(--saa-color-text-primary-1) bg-(--saa-color-button-secondary-bg) text-[13px] leading-[19px] tracking-[0.1px]">
                  {level.name}
                </span>
                <span>{level.condition}</span>
              </div>
              <p className="text-justify text-(length:--saa-type-14-size) leading-(--saa-type-14-line) tracking-(--saa-type-14-tracking)">
                {level.description}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-4">
        <h3 className={headingStyle}>{copy.senderHeading}</h3>
        <p className={paragraphStyle}>{copy.senderBody}</p>
        <ul className="grid grid-cols-3 justify-items-center gap-y-6 sm:px-6">
          {badgeNamesInRulesOrder.map((name) => (
            <li key={name} className="flex w-20 max-w-full flex-col items-center gap-2 text-center">
              <Image src={badgeImageSrc(name)} alt={name} width={64} height={64} unoptimized className="size-16" />
              {/* The picture already carries the name. */}
              <span aria-hidden="true" className="text-[11px] leading-4 tracking-[0.5px] uppercase">
                {name}
              </span>
            </li>
          ))}
        </ul>
        <p className={paragraphStyle}>{copy.collectionNote}</p>
      </section>
      <section className="flex flex-col gap-4">
        <h3 className="text-(length:--saa-type-24-size) leading-(--saa-type-24-line) text-(--saa-color-text-primary-1)">
          {copy.nationalHeading}
        </h3>
        <p className={paragraphStyle}>{copy.nationalBody}</p>
      </section>
    </div>
  );
}
