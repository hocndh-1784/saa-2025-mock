"use client";

import type { MouseEvent } from "react";

import { formatKudoTime } from "../../../features/kudos/format-kudo-time";
import type { KudoActionResult } from "../../../features/kudos/kudo-action-result";
import type { KudoCard } from "../../../features/kudos/kudo-card-types";
import type { Hashtag } from "../../../features/kudos/reference-list-queries";
import { KudoBody } from "../../../features/kudos/rich-text/kudo-body";
import type { HeartState } from "../../../features/kudos/toggle-heart";
import { useComingSoon } from "../../../lib/navigation/use-coming-soon";
import { ArrowUpRightIcon } from "../../shared/placeholder-icons";
import { KudoCardAttachments } from "./kudo-card-attachments";
import { KudoCardCopyLink } from "./kudo-card-copy-link";
import { KudoCardHashtags } from "./kudo-card-hashtags";
import { KudoCardHeartButton } from "./kudo-card-heart-button";
import { SentArrowIcon } from "./kudo-card-icons";
import { KudoCardPerson } from "./kudo-card-person";
import { cardActionButton, cardBodyText, cardDivider } from "./kudo-card-styles";

export type KudoCardLabels = {
  anonymous: string;
  copyLink: string;
  viewDetail: string;
  /** Name of a thumbnail, followed by its number. */
  attachment: string;
  /** The sentence shown for each star level, level 1 first. */
  starLevels: readonly [string, string, string];
  /** Marks a kudos hidden by moderation. Only the own profile sets it, because only a sender is given such a card. */
  hiddenChip?: string;
};

export type KudoCardViewProps = {
  card: KudoCard;
  /** The Highlight card offers "Xem chi tiết"; the All Kudos card shows thumbnails. */
  variant: "highlight" | "feed";
  viewerId: string;
  hashtags: readonly Hashtag[];
  /** Addresses of the attached pictures, in the order of `card.imagePaths`. */
  imageUrls: readonly string[];
  labels: KudoCardLabels;
  onToggleHeart: (kudoId: string) => Promise<KudoActionResult<HeartState>>;
  onSelectHashtag: (hashtagId: number) => void;
  /** The centre card of Highlight: its article carries `aria-current="true"`. */
  current?: boolean;
};

const cardFrame = "flex w-full min-w-0 flex-col items-start gap-4 bg-[#fff8e1] text-(--saa-color-button-primary-text)";
const frameOf = {
  highlight: `${cardFrame} rounded-(--saa-radius-16) border-4 border-(--saa-color-text-primary-1) px-4 pt-6 pb-4 sm:px-6`,
  feed: `${cardFrame} rounded-(--saa-radius-24) px-4 pt-6 pb-4 sm:px-10 sm:pt-10`,
} as const;
// Three lines of 32px on a Highlight card, five on an All Kudos card (rows B.4.2 and C.3.5).
const bodyCutOf = { highlight: "line-clamp-3 max-h-24", feed: "line-clamp-5 max-h-40" } as const;
const bodyText =
  "overflow-hidden text-justify text-(length:--saa-type-20-size) leading-(--saa-type-20-line) break-words [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-(--saa-color-border) [&_blockquote]:pl-3 [&_ol]:list-decimal [&_ol]:pl-6";

export function KudoCardView({
  card,
  variant,
  viewerId,
  hashtags,
  imageUrls,
  labels,
  onToggleHeart,
  onSelectHashtag,
  current = false,
}: KudoCardViewProps) {
  const showComingSoon = useComingSoon();
  // Nothing of the sender of an anonymous kudos is read, whatever the card object holds.
  const sender = card.isAnonymous ? null : card.sender;
  const isOwn = sender !== null && sender.id === viewerId;
  const anonymousName = card.anonymousNickname?.trim() || labels.anonymous;
  const created = new Date(card.createdAt);

  const openDetail = (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      return;
    }
    showComingSoon();
  };

  return (
    <article aria-current={current ? "true" : undefined} className={frameOf[variant]}>
      {card.status === "hidden" && labels.hiddenChip ? (
        <span className="self-end rounded-(--saa-radius-4) bg-(--saa-color-close-button-bg) px-2 text-(length:--saa-type-16-size) leading-(--saa-type-16-line) text-(--saa-color-text-secondary-1)">
          {labels.hiddenChip}
        </span>
      ) : null}
      <div className="relative flex w-full items-start justify-between gap-2 sm:gap-6">
        <KudoCardPerson
          person={sender}
          anonymousName={anonymousName}
          isViewer={isOwn}
          starSentences={labels.starLevels}
        />
        <span className="shrink-0 py-4">
          <SentArrowIcon />
        </span>
        <KudoCardPerson
          person={card.receiver}
          anonymousName={labels.anonymous}
          isViewer={card.receiver.id === viewerId}
          starSentences={labels.starLevels}
        />
      </div>
      <hr className={cardDivider} />
      <div className="flex w-full min-w-0 flex-col gap-4">
        <time dateTime={card.createdAt} className={`text-(--saa-color-text-secondary-2) ${cardBodyText}`}>
          {formatKudoTime(created)}
        </time>
        {card.title ? <p className={`text-center break-words ${cardBodyText}`}>{card.title}</p> : null}
        <div
          onClick={openDetail}
          className="cursor-pointer rounded-xl border border-(--saa-color-text-primary-1) bg-[rgba(255,234,158,0.4)] px-4 py-4 sm:px-6"
        >
          <div className={`${bodyText} ${bodyCutOf[variant]}`}>
            <KudoBody body={card.bodyJson} />
          </div>
        </div>
        {variant === "feed" && !card.isAnonymous ? (
          <KudoCardAttachments imageUrls={imageUrls} label={labels.attachment} />
        ) : null}
        <KudoCardHashtags hashtagIds={card.hashtagIds} hashtags={hashtags} onSelectHashtag={onSelectHashtag} />
      </div>
      <hr className={cardDivider} />
      <div className="relative flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <KudoCardHeartButton
          kudoId={card.id}
          heartedByViewer={card.heartedByViewer}
          heartCount={card.heartCount}
          canHeart={card.canHeart && !isOwn}
          onToggleHeart={onToggleHeart}
        />
        <div className="flex flex-wrap items-center gap-2">
          <KudoCardCopyLink kudoId={card.id} label={labels.copyLink} />
          {variant === "highlight" ? (
            <button type="button" onClick={showComingSoon} className={cardActionButton}>
              {labels.viewDetail}
              <ArrowUpRightIcon />
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
