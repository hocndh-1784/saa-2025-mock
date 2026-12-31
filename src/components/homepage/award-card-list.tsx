import Image from "next/image";
import Link from "next/link";
import { useId, type ReactNode } from "react";

import { ArrowUpRightIcon } from "../shared/placeholder-icons";

export type AwardCard = {
  title: string;
  imageSrc: string;
  description?: string;
  /** Where the whole card leads. Without it the card is plain content. */
  href?: string;
};

export type AwardCardListProps = {
  awards: AwardCard[];
  /** Text of the link line under a card that has an `href`. */
  detailLabel?: string;
};

const cardStyle = "flex flex-col gap-6 transition-[translate] duration-200 group-hover:-translate-y-2";

function AwardCardItem({ award, detailLabel }: { award: AwardCard; detailLabel?: string }) {
  const titleId = useId();

  const content: ReactNode = (
    <>
      <Image
        src={award.imageSrc}
        alt={award.title}
        width={336}
        height={336}
        unoptimized
        className="aspect-square h-auto w-full rounded-(--saa-radius-24) border border-(--saa-color-text-primary-1) shadow-(--saa-shadow-award-thumb) transition-shadow duration-200 group-hover:shadow-[0_4px_4px_0_rgba(0,0,0,0.25),0_0_16px_0_#fae287]"
      />
      <div className="flex flex-col gap-1">
        <h3
          id={titleId}
          className="text-(length:--saa-type-24-size) leading-(--saa-type-24-line) font-normal text-(--saa-color-text-primary-1)"
        >
          {award.title}
        </h3>
        {award.description ? (
          <p className="line-clamp-2 text-(length:--saa-type-16-size) leading-(--saa-type-16-line) font-normal tracking-(--saa-type-16-tracking-body)">
            {award.description}
          </p>
        ) : null}
        {award.href && detailLabel ? (
          <span className="flex items-center gap-1 py-4 text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-label)">
            {detailLabel}
            <ArrowUpRightIcon />
          </span>
        ) : null}
      </div>
    </>
  );

  return (
    <li className="group">
      {award.href ? (
        <Link href={award.href} aria-labelledby={titleId} className={`${cardStyle} rounded-(--saa-radius-24)`}>
          {content}
        </Link>
      ) : (
        <div className={cardStyle}>{content}</div>
      )}
    </li>
  );
}

export function AwardCardList({ awards, detailLabel }: AwardCardListProps) {
  return (
    <ul className="grid grid-cols-[minmax(0,336px)] gap-x-6 gap-y-20 font-bold md:grid-cols-[repeat(2,minmax(0,336px))] md:justify-between lg:grid-cols-[repeat(3,minmax(0,336px))]">
      {awards.map((award) => (
        <AwardCardItem key={award.title} award={award} detailLabel={detailLabel} />
      ))}
    </ul>
  );
}
