"use client";

import { useCallback } from "react";

import type { KudoFilters } from "@/features/kudos/kudo-filters";
import { loadKudoFeedPageAction } from "@/features/kudos/load-kudo-feed-page-action";

import { identityOfPage, KudoCardList, type KudoCardListData } from "./kudo-card-list";
import { useKudoFilterNavigation } from "./use-kudo-filter-navigation";

export type KudoFeedProps = KudoCardListData & { filters: KudoFilters };

/** The filter values as the address carries them. */
function addressFiltersOf(hashtagId: number | null, departmentCode: string | null) {
  const addressFilters: { hashtag?: string; department?: string } = {};
  if (hashtagId !== null) {
    addressFilters.hashtag = String(hashtagId);
  }
  if (departmentCode !== null) {
    addressFilters.department = departmentCode;
  }
  return addressFilters;
}

/**
 * All Kudos (rows C.2 to C.7). The list is keyed by the filters and the ids of
 * the first page: a kudos sent or removed gives a new first page and the list
 * starts again from it, while a first page with the same ids, such as after a
 * heart, keeps every page loaded so far.
 */
export function KudoFeed({ filters, ...list }: KudoFeedProps) {
  const { selectHashtag } = useKudoFilterNavigation(filters);
  const { hashtagId, departmentCode } = filters;
  const requestPage = useCallback(
    (cursor: string) => loadKudoFeedPageAction(addressFiltersOf(hashtagId, departmentCode), cursor),
    [hashtagId, departmentCode],
  );
  const listIdentity = [hashtagId ?? "", departmentCode ?? "", identityOfPage(list.firstPage)].join("|");

  return <KudoCardList key={listIdentity} {...list} requestPage={requestPage} onSelectHashtag={selectHashtag} />;
}
