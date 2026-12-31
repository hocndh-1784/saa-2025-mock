"use client";

import { useRouter } from "next/navigation";
import { useCallback, useTransition } from "react";

import type { KudoFilters } from "@/features/kudos/kudo-filters";

const boardPath = "/kudos";

function boardAddress(filters: KudoFilters): string {
  const params = new URLSearchParams();
  if (filters.hashtagId !== null) {
    params.set("hashtag", String(filters.hashtagId));
  }
  if (filters.departmentCode !== null) {
    params.set("department", filters.departmentCode);
  }
  const query = params.toString();
  return query ? `${boardPath}?${query}` : boardPath;
}

/**
 * The filters live in the address as `?hashtag=<id>&department=<code>`. A
 * change is a navigation to the board under the new pair, which the server
 * renders again; the scroll position stays where the visitor is.
 */
export function useKudoFilterNavigation(filters: KudoFilters) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { hashtagId, departmentCode } = filters;

  const selectHashtag = useCallback(
    (nextHashtagId: number | null) => {
      if (nextHashtagId !== null && !(Number.isSafeInteger(nextHashtagId) && nextHashtagId > 0)) {
        return;
      }
      startTransition(() => {
        router.push(boardAddress({ hashtagId: nextHashtagId, departmentCode }), { scroll: false });
      });
    },
    [router, departmentCode],
  );

  const selectDepartment = useCallback(
    (nextDepartmentCode: string | null) => {
      startTransition(() => {
        router.push(boardAddress({ hashtagId, departmentCode: nextDepartmentCode }), { scroll: false });
      });
    },
    [router, hashtagId],
  );

  return { selectHashtag, selectDepartment, isPending };
}
