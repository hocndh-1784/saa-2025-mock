"use client";

import { useCallback, useRef, useState } from "react";

import type { KudoActionResult } from "@/features/kudos/kudo-action-result";
import type { KudoCardWithImages, KudoFeedPageWithImages } from "@/features/kudos/sign-kudo-image-urls";

/** Asks the server for the page after a cursor. It must keep its identity between renders. */
export type RequestKudoPage = (cursor: string) => Promise<KudoActionResult<KudoFeedPageWithImages>>;

type FeedPagesState = {
  laterItems: KudoCardWithImages[];
  cursor: string | null;
  isLoading: boolean;
  hasFailed: boolean;
};

async function pageOrNull(requestPage: RequestKudoPage, cursor: string): Promise<KudoFeedPageWithImages | null> {
  try {
    const result = await requestPage(cursor);
    return result.ok ? result.data : null;
  } catch {
    return null;
  }
}

function appendUnseen(shown: KudoCardWithImages[], arrived: KudoCardWithImages[]): KudoCardWithImages[] {
  const shownIds = new Set(shown.map((entry) => entry.card.id));
  return [...shown, ...arrived.filter((entry) => !shownIds.has(entry.card.id))];
}

/**
 * The pages loaded after the first one, which the server renders. The
 * component that calls this is remounted when the first page changes, so the
 * state always belongs to one first page. One request runs at a time, a
 * failed request waits for the visitor to retry, and nothing is requested
 * once the server has answered that no page follows.
 */
export function useKudoFeedPages(requestPage: RequestKudoPage, cursorAfterFirstPage: string | null) {
  const [state, setState] = useState<FeedPagesState>({
    laterItems: [],
    cursor: cursorAfterFirstPage,
    isLoading: false,
    hasFailed: false,
  });
  const isRequesting = useRef(false);
  const { cursor } = state;

  const loadMore = useCallback(async () => {
    if (isRequesting.current || cursor === null) {
      return;
    }
    isRequesting.current = true;
    setState((current) => ({ ...current, isLoading: true, hasFailed: false }));
    const page = await pageOrNull(requestPage, cursor);
    isRequesting.current = false;
    setState((current) =>
      page === null
        ? { ...current, isLoading: false, hasFailed: true }
        : {
            laterItems: appendUnseen(current.laterItems, page.items),
            cursor: page.nextCursor,
            isLoading: false,
            hasFailed: false,
          },
    );
  }, [cursor, requestPage]);

  return {
    laterItems: state.laterItems,
    hasMore: cursor !== null,
    isLoading: state.isLoading,
    hasFailed: state.hasFailed,
    loadMore,
  };
}
