import type { KudoCardQuery } from "./kudo-card-reader";
import type { KudoFilters } from "./kudo-filters";

// hashtag ids are a PostgreSQL integer; a larger number would be an error there, not an empty result.
const maxHashtagId = 2_147_483_647;
const departmentCodePattern = /^[A-Za-z0-9_-]{1,32}$/;

export type CheckedKudoFilters = { hashtagId: number | null; departmentCode: string | null };

/**
 * Checks the two filters again where they meet the database. Null means a
 * value that no row can match: a hashtag id that is not a positive integer, or
 * a department code that is not a short plain word. The caller then answers
 * with an empty result and reads nothing (D-137).
 */
export function checkKudoFilters(filters: KudoFilters): CheckedKudoFilters | null {
  const hashtagId = filters.hashtagId ?? null;
  const departmentCode = filters.departmentCode ?? null;
  if (hashtagId !== null && !(Number.isSafeInteger(hashtagId) && hashtagId > 0 && hashtagId <= maxHashtagId)) {
    return null;
  }
  if (departmentCode !== null && !(typeof departmentCode === "string" && departmentCodePattern.test(departmentCode))) {
    return null;
  }
  return { hashtagId, departmentCode };
}

/**
 * Narrows a read of `kudo_cards` to published kudos under both filters, joined
 * with AND. The view also shows a viewer their own hidden kudos, so the status
 * filter is what keeps those off the board. Every value goes through a builder
 * method, which sends it as a parameter.
 */
export function publishedUnder(query: KudoCardQuery, filters: CheckedKudoFilters): KudoCardQuery {
  let scoped = query.eq("status", "published");
  if (filters.hashtagId !== null) {
    scoped = scoped.contains("hashtag_ids", [filters.hashtagId]);
  }
  if (filters.departmentCode !== null) {
    scoped = scoped.eq("receiver_department_code", filters.departmentCode);
  }
  return scoped;
}
