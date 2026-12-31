import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { getMyBadges } from "../../../src/features/profile/my-badges-query";
import { getMyStats } from "../../../src/features/profile/my-stats-query";
import { openSecretBox } from "../../../src/features/secret-box/open-secret-box";
import { seededBadges } from "../../fixtures/synthetic-kudos-states";
import { seededSecretBoxes } from "../../fixtures/synthetic-kudos-activity-states";
import { noActivity, viewerOne, writer } from "../support/data-layer-viewers";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";
import { countRows, expectNoError, signedInAs } from "../support/kudos-db-support";

const boxIds = seededSecretBoxes.slice(0, 3).map((box) => box.id);
const badgeNames = seededBadges.map((badge) => badge.name);

// Leaves box 1 unopened and boxes 2 and 3 opened, so exactly one box is left for the race.
// Only the service role writes secret_boxes, so the clients never do this.
async function leaveOneUnopenedBox(service: SupabaseClient): Promise<void> {
  const reset = await service
    .from("secret_boxes")
    .update({ status: "unopened", badge_id: null, opened_at: null })
    .eq("id", boxIds[0]);
  expectNoError(reset.error, "reset the first box to unopened (table secret_boxes)");
  for (const id of boxIds.slice(1)) {
    const opened = await service
      .from("secret_boxes")
      .update({ status: "opened", badge_id: 1, opened_at: new Date().toISOString() })
      .eq("id", id);
    expectNoError(opened.error, "open a spare box (table secret_boxes)");
  }
}

export function registerSecretBoxCases(getClients: () => LocalSupabaseTestClients): void {
  describe("opening a secret box (AC-K-06, SB-2, SB-3, SB-5, PF-8)", () => {
    it("opens one box for the owner and reports the badge and the boxes left", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, viewerOne);

      const result = await openSecretBox(client);

      expect(result.ok, "the box is opened").toBe(true);
      if (!result.ok) return;
      expect(badgeNames).toContain(result.data.badgeName);
      expect(result.data.boxesLeft).toBe(2);
      expect(await countRows(clients.serviceRole, "secret_boxes", { owner_id: viewerOne.id, status: "opened" })).toBe(3);
    });

    it("the opened badge shows in my badges and the box counts in my stats", async () => {
      const client = await signedInAs(getClients(), viewerOne);
      const opened = await openSecretBox(client);
      expect(opened.ok, "the box is opened").toBe(true);
      if (!opened.ok) return;

      const badges = await getMyBadges(client);
      const stats = await getMyStats(client);

      expect(badges.ok && badges.data.map((badge) => badge.badgeName)).toContain(opened.data.badgeName);
      expect(badges.ok && badges.data).toHaveLength(3);
      expect(stats.ok && stats.data.boxesUnopened, "unopened boxes after one open").toBe(2);
      expect(stats.ok && stats.data.boxesOpened, "opened boxes after one open").toBe(3);
    });

    it.each([
      ["an account with no boxes", noActivity],
      ["the writer, who holds no boxes", writer],
    ])("refuses %s with no_unopened_box", async (_label, account) => {
      const client = await signedInAs(getClients(), account);

      expect(await openSecretBox(client)).toEqual({ ok: false, error: "no_unopened_box" });
    });

    it("answers an anonymous reader with not_signed_in", async () => {
      expect(await openSecretBox(getClients().anon)).toEqual({ ok: false, error: "not_signed_in" });
    });

    it("two open requests with one box left give one success and one refusal, and never below zero", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, viewerOne);

      for (let round = 1; round <= 3; round += 1) {
        await leaveOneUnopenedBox(clients.serviceRole);
        const results = await Promise.all(Array.from({ length: 6 }, () => openSecretBox(client)));
        const served = results.filter((result) => result.ok);
        const refused = results.filter((result) => !result.ok && result.error === "no_unopened_box");
        expect(served, `round ${round}: exactly one open succeeds`).toHaveLength(1);
        expect(refused, `round ${round}: the other five are refused`).toHaveLength(5);
        expect(
          await countRows(clients.serviceRole, "secret_boxes", { owner_id: viewerOne.id, status: "unopened" }),
          `round ${round}: no unopened box is left`,
        ).toBe(0);
      }
    });
  });
}
