"use client";

import { useRouter } from "next/navigation";

import { loadMyKudosPageAction } from "@/features/profile/load-my-kudos-page-action";

import { identityOfPage, KudoCardList, type KudoCardListData } from "../kudos/board/kudo-card-list";

/** The kudos the signed-in person sent or received. A hashtag leads to the board filtered by it. */
export function MyKudoList(props: KudoCardListData) {
  const router = useRouter();

  return (
    <KudoCardList
      key={identityOfPage(props.firstPage)}
      {...props}
      requestPage={loadMyKudosPageAction}
      onSelectHashtag={(hashtagId) => router.push(`/kudos?hashtag=${hashtagId}`)}
    />
  );
}
