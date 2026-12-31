import { describe, expect, it } from "vitest";

import {
  getDepartments,
  getHashtags,
  getLatestPrizeRecipients,
  getLatestStarLevelChanges,
} from "../../../src/features/kudos/reference-list-queries";
import { getSpotlight } from "../../../src/features/spotlight/spotlight-query";
import { departmentCodes, syntheticAccountId } from "../../fixtures/synthetic-accounts";
import { seededHashtags } from "../../fixtures/synthetic-kudos-states";
import {
  seededPrizeTenNewestAccounts,
  seededStarLevelTenNewest,
} from "../../fixtures/synthetic-kudos-activity-states";
import { publishedKudoIds } from "../support/data-layer-oracles";
import { viewerOne } from "../support/data-layer-viewers";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";
import { countRows, signedInAs } from "../support/kudos-db-support";

const spotlightEntryKeys = "createdAt,kudoId,receiverName";

export function registerListCases(getClients: () => LocalSupabaseTestClients): void {
  describe("the reference lists and the sidebar lists (KB-11, KB-17, KB-18, KB-19)", () => {
    it("lists the thirteen hashtags in id order", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      expect(await getHashtags(client)).toEqual({ ok: true, data: seededHashtags });
    });

    // Expected to fail until a grant lets a signed-in client read departments (D-35).
    it("lists the fifty departments in code order", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await getDepartments(client);

      expect(result.ok, "the department list is served to a signed-in client").toBe(true);
      if (!result.ok) return;
      expect(result.data.map((department) => department.code)).toEqual(departmentCodes);
    });

    it("lists the ten newest prize recipients, newest first", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await getLatestPrizeRecipients(client);

      expect(result.ok, "the prize list is served").toBe(true);
      if (!result.ok) return;
      expect(result.data.map((recipient) => recipient.profileId)).toEqual(
        seededPrizeTenNewestAccounts.map((account) => syntheticAccountId(account)),
      );
    });

    it("lists the ten newest star-level changes, newest first", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await getLatestStarLevelChanges(client);

      expect(result.ok, "the star-level list is served").toBe(true);
      if (!result.ok) return;
      expect(result.data.map(({ profileId, starLevel }) => ({ profileId, starLevel }))).toEqual(
        seededStarLevelTenNewest.map(([account, level]) => ({ profileId: syntheticAccountId(account), starLevel: level })),
      );
    });

    it("the spotlight total is the published count, with one receiver entry per published kudos", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, viewerOne);

      const result = await getSpotlight(client);

      expect(result.ok, "the spotlight is served").toBe(true);
      if (!result.ok) return;
      const published = await publishedKudoIds(clients.serviceRole);
      expect(result.data.total, "the published count").toBe(published.length);
      expect(await countRows(clients.serviceRole, "kudos", { status: "published" })).toBe(result.data.total);
      expect(result.data.receivers.map((entry) => entry.kudoId).sort(), "hidden kudos are absent").toEqual(
        [...published].sort(),
      );
    });

    it("each spotlight entry carries only the receiver name and the time, so no sender can leak", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await getSpotlight(client);

      expect(result.ok, "the spotlight is served").toBe(true);
      if (!result.ok) return;
      const shapes = new Set(result.data.receivers.map((entry) => Object.keys(entry).sort().join(",")));
      expect(shapes).toEqual(new Set([spotlightEntryKeys]));
    });
  });
}
