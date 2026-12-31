import { describe, expect, it } from "vitest";

import { searchSunners, type SunnerHit } from "../../../src/features/sunners/search-sunners-query";
import { syntheticAccountId } from "../../fixtures/synthetic-accounts";
import { profileOf } from "../support/data-layer-oracles";
import { viewerOne } from "../support/data-layer-viewers";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";
import { signedInAs } from "../support/kudos-db-support";

const stripMarks = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const refusedTerms = ["%", "_", "*"];
const emptyHits = { ok: true, data: [] };

function idsOfHits(hits: SunnerHit[]): string[] {
  return hits.map((hit) => hit.id);
}

export function registerSearchCases(getClients: () => LocalSupabaseTestClients): void {
  describe("searching Sunners by name (KC-2, A-17)", () => {
    it("one character or more finds names that contain it, ignoring case and diacritics", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await searchSunners(client, "s");

      expect(result.ok, "the search is served").toBe(true);
      if (!result.ok) return;
      expect(result.data.length, "at least one match").toBeGreaterThan(0);
      expect(result.data.every((hit) => stripMarks(hit.name).includes("s")), "every hit contains the term").toBe(true);
    });

    it("gives at most ten results", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await searchSunners(client, "sunner");

      expect(result.ok, "the search is served").toBe(true);
      if (!result.ok) return;
      expect(result.data).toHaveLength(10);
    });

    it("matches a term in another case or with a diacritic against the same name", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, viewerOne);
      const name = String((await profileOf(clients.serviceRole, syntheticAccountId(4))).full_name);
      expect(name, "the name starts with the synthetic prefix").toMatch(/^Sunner /);

      for (const term of [name.toUpperCase(), name.replace(/^Sunner/, "Sünner").toUpperCase()]) {
        const result = await searchSunners(client, term);
        expect(result.ok, `the search for ${term} is served`).toBe(true);
        if (!result.ok) return;
        expect(idsOfHits(result.data), `the search for ${term} finds the same person`).toContain(syntheticAccountId(4));
      }
    });

    it("leaves the caller out of the results", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await searchSunners(client, "sunner");

      expect(result.ok, "the search is served").toBe(true);
      if (!result.ok) return;
      expect(idsOfHits(result.data)).not.toContain(viewerOne.id);
    });

    it.each(refusedTerms)("treats %s as a plain character and matches nothing", async (term) => {
      const client = await signedInAs(getClients(), viewerOne);

      expect(await searchSunners(client, term)).toEqual(emptyHits);
    });

    it("returns nothing for an empty term", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      expect(await searchSunners(client, "")).toEqual(emptyHits);
    });

    it("returns nothing for a term longer than fifty characters", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      expect(await searchSunners(client, "s".repeat(51))).toEqual(emptyHits);
    });

    it.each(["x') or true --", "sunner,status.eq.hidden"])(
      "matches nothing and raises no error for the syntax in %s",
      async (term) => {
        const client = await signedInAs(getClients(), viewerOne);

        expect(await searchSunners(client, term)).toEqual(emptyHits);
      },
    );
  });
}
