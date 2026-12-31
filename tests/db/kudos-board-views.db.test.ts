import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

import { syntheticAccountId, userA, userB } from "../fixtures/synthetic-accounts";
import {
  seededAnonymousKudos,
  seededFilterPairs,
  seededHighlightOrder,
  seededKudos,
} from "../fixtures/synthetic-kudos-named-cases";
import { seededTotals } from "../fixtures/synthetic-kudos-states";
import { isolateKudosState } from "./support/kudos-db-snapshot";
import { connectToLocalSupabase, type LocalSupabaseTestClients } from "./support/local-supabase-test-clients";
import { accountNumbered, expectNoError, readRows, signedInAs } from "./support/kudos-db-support";

const anonymousSenderAccount = accountNumbered(20);
const anonymousSenderIds = [20, 21, 22].map((account) => syntheticAccountId(account));

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

isolateKudosState(() => supabase.serviceRole);

async function visibleKudosIds(client: SupabaseClient): Promise<string[]> {
  const { data, error } = await client.from("kudo_cards").select("id");
  expectNoError(error, "read kudo_cards ids");
  return (data ?? []).map((row) => String(row.id));
}

describe("kudo_cards shows published kudos and hides the rest (KB-23)", () => {
  it("lists every published kudos to a signed-in user and none of the hidden ones", async () => {
    const client = await signedInAs(supabase, userA);
    const ids = await visibleKudosIds(client);

    expect(ids, "published kudos visible to user A").toHaveLength(seededTotals.publishedKudos);
    expect(ids).not.toContain(seededKudos.hiddenMostHearts.id);
    expect(ids).not.toContain(seededKudos.hiddenPlain.id);
  });

  it("shows a hidden kudos only to its sender", async () => {
    const senderClient = await signedInAs(supabase, anonymousSenderAccount);
    const otherClient = await signedInAs(supabase, userB);

    const senderIds = await visibleKudosIds(senderClient);
    const otherIds = await visibleKudosIds(otherClient);

    expect(senderIds, "the sender sees the hidden kudos").toContain(seededKudos.hiddenMostHearts.id);
    expect(senderIds, "the sender sees published kudos plus their one hidden kudos").toHaveLength(
      seededTotals.publishedKudos + 1,
    );
    expect(otherIds, "another user does not see it").not.toContain(seededKudos.hiddenMostHearts.id);
    expect(otherIds, "another user sees only published kudos").toHaveLength(seededTotals.publishedKudos);
  });
});

describe("kudo_cards blanks the sender of an anonymous kudos (AC-K-01, KB-22)", () => {
  it("hides the sender id, name, avatar and department from another user, and keeps the nickname", async () => {
    const client = await signedInAs(supabase, userB);
    const [sender] = await readRows(supabase.serviceRole, "profiles", "full_name", { id: anonymousSenderAccount.id });
    const cardOf = async (id: string) => {
      const { data, error } = await client.from("kudo_cards").select("*").eq("id", id);
      expectNoError(error, `read kudo_cards row ${id}`);
      return (data ?? [])[0] as Record<string, unknown> | undefined;
    };

    for (const kudo of seededAnonymousKudos) {
      const card = await cardOf(kudo.id);
      expect(card, `anonymous kudos ${kudo.id} is visible`).toBeDefined();
      expect(card, `sender columns of ${kudo.id} are blank for user B`).toMatchObject({
        sender_id: null,
        sender_name: null,
        sender_avatar_path: null,
        sender_department_code: null,
        anonymous_nickname: kudo.nickname,
      });
    }

    expect(sender, "the sender's profile exists").toBeDefined();
    const cardText = JSON.stringify(await cardOf(seededKudos.anonWithNickname.id));
    expect(cardText, "no field of the card carries the sender's id").not.toContain(anonymousSenderAccount.id);
    expect(cardText, "no field of the card carries the sender's name").not.toContain(String(sender?.full_name));
  });

  it("shows the sender their own anonymous kudos with their id", async () => {
    const client = await signedInAs(supabase, anonymousSenderAccount);

    const { data, error } = await client.from("kudo_cards").select("sender_id").eq("id", seededKudos.anonWithNickname.id);

    expectNoError(error, "sender reads their own anonymous kudos");
    expect(data).toEqual([{ sender_id: anonymousSenderAccount.id }]);
  });

  it("returns no anonymous kudos when filtered by the real sender, for another user", async () => {
    const client = await signedInAs(supabase, userB);

    const { data, error } = await client
      .from("kudo_cards")
      .select("id")
      .eq("sender_id", anonymousSenderAccount.id)
      .eq("is_anonymous", true);

    expectNoError(error, "filter kudo_cards by the real sender of an anonymous kudos");
    expect(data, "the filter by sender finds no anonymous kudos").toEqual([]);
  });

  it("serves no sender id of an anonymous kudos through kudo_cards or spotlight_receivers", async () => {
    const client = await signedInAs(supabase, userB);

    const cards = await client.from("kudo_cards").select("*").eq("is_anonymous", true);
    const spotlight = await client.from("spotlight_receivers").select("*");

    expectNoError(cards.error, "read anonymous kudo_cards rows");
    expectNoError(spotlight.error, "read spotlight_receivers");
    const text = JSON.stringify([cards.data, spotlight.data]);
    for (const senderId of anonymousSenderIds) {
      expect(text, `no row carries the sender id ${senderId}`).not.toContain(senderId);
    }
  });
});

describe("board queries over kudo_cards (KB-2, KB-7, KB-10, KB-14, KB-19)", () => {
  it("orders the highlight by heart count, newer first on a tie, and keeps five", async () => {
    const client = await signedInAs(supabase, userA);

    const { data, error } = await client
      .from("kudo_cards")
      .select("id")
      .order("heart_count", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(5);

    expectNoError(error, "highlight query over kudo_cards");
    expect((data ?? []).map((row) => row.id)).toEqual(seededHighlightOrder);
  });

  it("reports whether the viewer has hearted each kudos", async () => {
    const hearterClient = await signedInAs(supabase, userB);
    const otherClient = await signedInAs(supabase, userA);
    const topFirst = seededKudos.topFirst.id;

    const asHearter = await hearterClient.from("kudo_cards").select("hearted_by_viewer").eq("id", topFirst);
    const asOther = await otherClient.from("kudo_cards").select("hearted_by_viewer").eq("id", topFirst);

    expectNoError(asHearter.error, "hearted flag for the hearter");
    expectNoError(asOther.error, "hearted flag for another user");
    expect(asHearter.data).toEqual([{ hearted_by_viewer: true }]);
    expect(asOther.data).toEqual([{ hearted_by_viewer: false }]);
  });

  it("matches the hashtag and department together, and returns the two kudos of the pair", async () => {
    const client = await signedInAs(supabase, userA);
    const { hashtagId, departmentCode, kudoIds } = seededFilterPairs.twoMatches;

    const { data, error } = await client
      .from("kudo_cards")
      .select("id")
      .contains("hashtag_ids", [hashtagId])
      .eq("receiver_department_code", departmentCode);

    expectNoError(error, "filter kudo_cards by hashtag and department");
    expect((data ?? []).map((row) => String(row.id)).sort()).toEqual([...kudoIds].sort());
  });

  it("returns no kudos for a hashtag and department pair with no match", async () => {
    const client = await signedInAs(supabase, userA);
    const { hashtagId, departmentCode } = seededFilterPairs.noMatches;

    const { data, error } = await client
      .from("kudo_cards")
      .select("id")
      .contains("hashtag_ids", [hashtagId])
      .eq("receiver_department_code", departmentCode);

    expectNoError(error, "empty filter over kudo_cards");
    expect(data).toEqual([]);
  });

  it("gives the spotlight one node per published kudos, anonymous ones included", async () => {
    const client = await signedInAs(supabase, userA);

    const { data, error } = await client.from("spotlight_receivers").select("kudo_id");

    expectNoError(error, "read spotlight_receivers");
    const ids = (data ?? []).map((row) => String(row.kudo_id));
    expect(ids, "one node per published kudos").toHaveLength(seededTotals.publishedKudos);
    expect(ids).toContain(seededKudos.anonWithNickname.id);
    expect(ids).not.toContain(seededKudos.hiddenMostHearts.id);
  });
});
