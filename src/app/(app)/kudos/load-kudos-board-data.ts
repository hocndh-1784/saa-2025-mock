import "server-only";

import { getHighlightKudos } from "@/features/kudos/highlight-queries";
import { getKudoFeedPage } from "@/features/kudos/kudo-feed-queries";
import { parseKudoFilters, type KudoFilters, type KudoSearchParams } from "@/features/kudos/kudo-filters";
import {
  getDepartments,
  getHashtags,
  type Department,
  type Hashtag,
} from "@/features/kudos/reference-list-queries";
import {
  signKudoImageUrls,
  type KudoCardWithImages,
  type KudoFeedPageWithImages,
} from "@/features/kudos/sign-kudo-image-urls";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";

export type KudosBoardData = {
  filters: KudoFilters;
  hashtags: Hashtag[];
  departments: Department[];
  highlight: KudoCardWithImages[];
  highlightFailed: boolean;
  firstFeedPage: KudoFeedPageWithImages;
  feedFailed: boolean;
};

/**
 * Everything the board shows for one request, read as the caller. A read that
 * fails leaves its list empty and sets its flag, so the page still renders.
 */
export async function loadKudosBoardData(searchParams: KudoSearchParams): Promise<KudosBoardData> {
  const client = await createSupabaseServerClient();
  const [hashtagsResult, departmentsResult] = await Promise.all([getHashtags(client), getDepartments(client)]);
  const hashtags = hashtagsResult.ok ? hashtagsResult.data : [];
  const departments = departmentsResult.ok ? departmentsResult.data : [];
  const filters = parseKudoFilters(searchParams, {
    hashtagIds: hashtags.map((hashtag) => hashtag.id),
    departmentCodes: departments.map((department) => department.code),
  });

  const [highlightResult, feedResult] = await Promise.all([
    getHighlightKudos(client, filters),
    getKudoFeedPage(client, filters, null),
  ]);
  const highlightCards = highlightResult.ok ? highlightResult.data : [];
  const feedPage = feedResult.ok ? feedResult.data : { items: [], nextCursor: null };
  const withImages = await signKudoImageUrls(client, [...highlightCards, ...feedPage.items]);

  return {
    filters,
    hashtags,
    departments,
    highlight: withImages.slice(0, highlightCards.length),
    highlightFailed: !highlightResult.ok,
    firstFeedPage: { items: withImages.slice(highlightCards.length), nextCursor: feedPage.nextCursor },
    feedFailed: !feedResult.ok,
  };
}
