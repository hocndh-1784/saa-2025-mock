"use client";

import { useState, type CSSProperties } from "react";

import type { Hashtag } from "@/features/kudos/reference-list-queries";
import type { KudoCardWithImages } from "@/features/kudos/sign-kudo-image-urls";
import { toggleHeartAction } from "@/features/kudos/toggle-heart-action";

import { KudoCardView, type KudoCardLabels } from "../card/kudo-card-view";
import { ChevronRightIcon } from "../../shared/placeholder-icons";
import { HighlightPager } from "./highlight-pager";

export type HighlightDeckProps = {
  cards: readonly KudoCardWithImages[];
  viewerId: string;
  hashtags: readonly Hashtag[];
  previousLabel: string;
  nextLabel: string;
  cardLabels: KudoCardLabels;
  onSelectHashtag: (hashtagId: number) => void;
};

const cardGapPx = 24;

// 528px is the card of frame node 2940:13464; on a narrow window the card takes the width between the gutters.
const deckSizes = {
  "--highlight-card-width": "min(528px, calc(100vw - 2 * var(--saa-space-page-gutter-fluid)))",
} as CSSProperties;

const sideStyle = "pointer-events-none absolute inset-y-0 z-10 hidden w-[400px] items-center xl:flex";
const previousSideStyle =
  "left-0 bg-[linear-gradient(90deg,var(--saa-color-page-bg)_50%,rgba(255,255,255,0)_100%)] pl-20";
const nextSideStyle =
  "right-0 justify-center bg-[linear-gradient(270deg,var(--saa-color-page-bg)_50%,rgba(255,255,255,0)_100%)] pr-10 pl-20";
const sideArrowStyle =
  "pointer-events-auto flex size-20 items-center justify-center rounded-(--saa-radius-4) p-2.5 hover:bg-(--saa-color-button-secondary-bg) disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";

/**
 * The Highlight carousel (rows B.2 to B.5): every card stays mounted in one
 * row and the row slides, so a card keeps its state while the visitor walks.
 * The centre card is followed by its id, which keeps it in the centre when a
 * heart changes the order. Only that card reacts; the others are inert.
 */
export function HighlightDeck({
  cards,
  viewerId,
  hashtags,
  previousLabel,
  nextLabel,
  cardLabels,
  onSelectHashtag,
}: HighlightDeckProps) {
  const [activeId, setActiveId] = useState<string | null>(() => cards[0]?.card.id ?? null);
  const activePosition = cards.findIndex((entry) => entry.card.id === activeId);
  const index = activePosition === -1 ? 0 : activePosition;

  const goTo = (position: number) => {
    const target = cards[position];
    if (target) {
      setActiveId(target.card.id);
    }
  };
  const goToPrevious = () => goTo(index - 1);
  const goToNext = () => goTo(index + 1);
  const isFirst = index === 0;
  const isLast = index === cards.length - 1;

  return (
    <div className="flex flex-col gap-10">
      <div className="relative -mx-(--saa-space-page-gutter-fluid) overflow-x-clip" style={deckSizes}>
        <div className={`${sideStyle} ${previousSideStyle}`}>
          <button
            type="button"
            aria-label={previousLabel}
            disabled={isFirst}
            onClick={goToPrevious}
            className={sideArrowStyle}
          >
            <ChevronRightIcon className="size-[60px] rotate-180" />
          </button>
        </div>
        <div
          className="ml-[50%] flex w-max items-stretch transition-transform duration-300 motion-reduce:transition-none"
          style={{
            gap: cardGapPx,
            transform: `translateX(calc(${index} * -1 * (var(--highlight-card-width) + ${cardGapPx}px) - var(--highlight-card-width) / 2))`,
          }}
        >
          {cards.map(({ card, imageUrls }, position) => {
            const isActive = position === index;
            return (
              <div
                key={card.id}
                inert={!isActive}
                aria-hidden={isActive ? undefined : true}
                className={`flex w-(--highlight-card-width) shrink-0 flex-col transition-opacity duration-300 motion-reduce:transition-none ${isActive ? "" : "opacity-40 xl:opacity-100"}`}
              >
                <KudoCardView
                  card={card}
                  variant="highlight"
                  current={isActive}
                  viewerId={viewerId}
                  hashtags={hashtags}
                  imageUrls={imageUrls}
                  labels={cardLabels}
                  onToggleHeart={toggleHeartAction}
                  onSelectHashtag={onSelectHashtag}
                />
              </div>
            );
          })}
        </div>
        <div className={`${sideStyle} ${nextSideStyle}`}>
          <button type="button" aria-label={nextLabel} disabled={isLast} onClick={goToNext} className={sideArrowStyle}>
            <ChevronRightIcon className="size-[60px]" />
          </button>
        </div>
      </div>
      <div className="flex justify-center">
        <HighlightPager
          index={index}
          total={cards.length}
          previousLabel={previousLabel}
          nextLabel={nextLabel}
          onPrevious={goToPrevious}
          onNext={goToNext}
        />
      </div>
    </div>
  );
}
