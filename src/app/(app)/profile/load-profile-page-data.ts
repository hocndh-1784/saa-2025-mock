import "server-only";

import { getHashtags, type Hashtag } from "@/features/kudos/reference-list-queries";
import { signKudoImageUrls, type KudoFeedPageWithImages } from "@/features/kudos/sign-kudo-image-urls";
import { getMyBadges, getMyDepartmentCode, getMyKudosPage, getMyStats, type MyStats } from "@/features/profile";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";

export type ProfilePageData = {
  departmentCode: string | null;
  stats: MyStats | null;
  /** Null when the read failed, which is not the same as no badge. */
  collectedBadgeNames: string[] | null;
  hashtags: Hashtag[];
  firstPage: KudoFeedPageWithImages;
  listFailed: boolean;
};

/**
 * Everything the own profile shows. No argument names a person: each query
 * reads for the user the auth server confirms, so an id in the address has no
 * way in. A read that fails leaves its part empty and the page still renders.
 */
export async function loadProfilePageData(): Promise<ProfilePageData> {
  const client = await createSupabaseServerClient();
  const [department, stats, badges, hashtags, kudos] = await Promise.all([
    getMyDepartmentCode(client),
    getMyStats(client),
    getMyBadges(client),
    getHashtags(client),
    getMyKudosPage(client, null),
  ]);
  const page = kudos.ok ? kudos.data : { items: [], nextCursor: null };

  return {
    departmentCode: department.ok ? department.data : null,
    stats: stats.ok ? stats.data : null,
    collectedBadgeNames: badges.ok ? badges.data.map((badge) => badge.badgeName) : null,
    hashtags: hashtags.ok ? hashtags.data : [],
    firstPage: { items: await signKudoImageUrls(client, page.items), nextCursor: page.nextCursor },
    listFailed: !kudos.ok,
  };
}
