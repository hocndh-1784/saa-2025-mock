import type { KudoFilters } from "../../../src/features/kudos/kudo-filters";
import { accountNumbered } from "./kudos-db-support";

// The only three accounts the Kudos data layer run signs in, once each, which
// keeps the run inside the sign-in limit of 30 per five minutes.
// Account 1 owns the boxes and sent the top kudos. Account 3 is the writer.
// Account 39 has no activity at all.
export const viewerOne = accountNumbered(1);
export const writer = accountNumbered(3);
export const noActivity = accountNumbered(39);

export const noFilters: KudoFilters = { hashtagId: null, departmentCode: null };
