"use client";

import type { Hashtag } from "@/features/kudos/reference-list-queries";
import type { KudoFeedPageWithImages } from "@/features/kudos/sign-kudo-image-urls";
import { toggleHeartAction } from "@/features/kudos/toggle-heart-action";

import { KudoCardView, type KudoCardLabels } from "../card/kudo-card-view";
import type { FeedLabels } from "./board-labels";
import { BoardNotice } from "./board-notice";
import { FeedEndSentinel } from "./feed-end-sentinel";
import { useKudoFeedPages, type RequestKudoPage } from "./use-kudo-feed-pages";

/** What the server gives any list of kudos cards. */
export type KudoCardListData = {
  /** The newest page, rendered by the server on every request and after every write. */
  firstPage: KudoFeedPageWithImages;
  /** The read failed, which is not the same as no kudos. */
  loadFailed: boolean;
  viewerId: string;
  hashtags: readonly Hashtag[];
  labels: FeedLabels;
  cardLabels: KudoCardLabels;
};

export type KudoCardListProps = KudoCardListData & {
  requestPage: RequestKudoPage;
  onSelectHashtag: (hashtagId: number) => void;
};

const noteStyle =
  "text-center text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-body) text-(--saa-color-text-secondary-2)";

/** The ids of a page as one string: a list keyed by it starts again when a kudos is sent or removed. */
export function identityOfPage(page: KudoFeedPageWithImages): string {
  return page.items.map((entry) => entry.card.id).join("|");
}

/** Kudos cards under each other, with the next page loaded when the visitor reaches the end. */
export function KudoCardList({
  firstPage,
  loadFailed,
  viewerId,
  hashtags,
  labels,
  cardLabels,
  requestPage,
  onSelectHashtag,
}: KudoCardListProps) {
  const { laterItems, hasMore, isLoading, hasFailed, loadMore } = useKudoFeedPages(requestPage, firstPage.nextCursor);
  const firstPageIds = new Set(firstPage.items.map((entry) => entry.card.id));
  const items = [...firstPage.items, ...laterItems.filter((entry) => !firstPageIds.has(entry.card.id))];

  if (items.length === 0) {
    return <BoardNotice text={loadFailed ? labels.loadError : labels.noKudos} isError={loadFailed} />;
  }

  return (
    <div className="flex flex-col gap-6">
      {items.map(({ card, imageUrls }) => (
        <KudoCardView
          key={card.id}
          card={card}
          variant="feed"
          viewerId={viewerId}
          hashtags={hashtags}
          imageUrls={imageUrls}
          labels={cardLabels}
          onToggleHeart={toggleHeartAction}
          onSelectHashtag={onSelectHashtag}
        />
      ))}
      {hasMore && !hasFailed ? <FeedEndSentinel onReach={loadMore} /> : null}
      <p aria-live="polite" className={noteStyle}>
        {isLoading ? labels.loadingMore : null}
      </p>
      {hasFailed ? (
        <div role="alert" className={`flex flex-wrap items-center justify-center gap-4 ${noteStyle}`}>
          <span>{labels.loadMoreFailed}</span>
          <button
            type="button"
            onClick={loadMore}
            className="rounded-(--saa-radius-4) border border-(--saa-color-border) bg-(--saa-color-button-secondary-bg) px-4 py-2 text-(--saa-color-text-secondary-1) hover:text-(--saa-color-text-primary-1)"
          >
            {labels.retry}
          </button>
        </div>
      ) : null}
    </div>
  );
}
