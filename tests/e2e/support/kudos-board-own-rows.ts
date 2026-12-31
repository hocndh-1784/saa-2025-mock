import { randomUUID } from "node:crypto";

import { syntheticAccountId, syntheticAccounts } from "../../fixtures/synthetic-accounts";
import { seededHashtags } from "../../fixtures/synthetic-kudos-states";
import { localServiceRoleClient } from "./local-service-role-client";
import { departmentOfAccount } from "./kudos-board-seed-facts";

// Kudos rows a board test writes for itself, the way scripts/seed-synthetic-kudos.mjs
// writes the seed: with the service role, straight into the tables. Accounts 28
// to 31 are set aside for this. Every row carries a "Synthetic e2e board" text
// with a random ending, and a test removes its own rows by id.

export const ownRowAccounts = { receiver: 28, viewer: 29, namedSender: 30, hiddenSender: 31 } as const;
export const viewer = syntheticAccounts[ownRowAccounts.viewer - 1];
export const ownRowDepartment = departmentOfAccount(ownRowAccounts.receiver);

const everySyntheticE2eRow = "Synthetic e2e%";
const everyBoardTestRow = "Synthetic e2e board";

export type OwnKudo = { id: string; marker: string };

export type OwnKudoInput = {
  /** Starts with "Synthetic e2e board" and names the spec. A random ending makes the marker of each row unique. */
  markerPrefix: string;
  sender: number;
  hashtagId: number;
  nickname?: string;
  /** Text after the marker. The stored rich body is one paragraph of the whole text unless `bodyJson` is given. */
  extraText?: string;
  bodyJson?: (marker: string) => unknown;
};

type QueryResult = { data: unknown; error: { message: string } | null };

function rowsOf(result: QueryResult, what: string): Record<string, unknown>[] {
  if (result.error || !Array.isArray(result.data)) {
    throw new Error(`Board test setup could not read ${what}: ${result.error?.message ?? "no rows returned"}`);
  }
  return result.data as Record<string, unknown>[];
}

function requireWritten(error: { message: string } | null, what: string): void {
  if (error) {
    throw new Error(`Board test setup could not write ${what}: ${error.message}`);
  }
}

/**
 * A hashtag that no published seeded kudos to the department carries, so the
 * board filtered by both shows only rows written by the tests. Rows of other
 * running specs are left out of the search by their "Synthetic e2e" text.
 */
export async function hashtagUnusedInDepartment(departmentCode: string): Promise<{ id: number; name: string }> {
  const client = localServiceRoleClient();
  const receivers = rowsOf(
    await client.from("profiles").select("id").eq("department_code", departmentCode),
    "the profiles of the department",
  );
  const kudos = rowsOf(
    await client
      .from("kudos")
      .select("id")
      .in("receiver_id", receivers.map((row) => String(row.id)))
      .eq("status", "published")
      .not("body_text", "like", everySyntheticE2eRow),
    "the seeded kudos of the department",
  );
  const tags = rowsOf(
    await client.from("kudo_hashtags").select("hashtag_id").in("kudo_id", kudos.map((row) => String(row.id))),
    "the hashtags of those kudos",
  );
  const used = new Set(tags.map((row) => Number(row.hashtag_id)));
  const unused = seededHashtags.find((hashtag) => !used.has(hashtag.id));
  if (!unused) {
    throw new Error(`Every hashtag is used by a seeded kudos to ${departmentCode}; the seed has changed.`);
  }
  return unused;
}

export async function insertOwnKudo(input: OwnKudoInput): Promise<OwnKudo> {
  const client = localServiceRoleClient();
  const id = randomUUID();
  const marker = `${input.markerPrefix} ${id.slice(0, 8)}`;
  const text = input.extraText ? `${marker} ${input.extraText}` : marker;
  const plainBody = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] };

  const kudo = await client.from("kudos").insert({
    id,
    sender_id: syntheticAccountId(input.sender),
    receiver_id: syntheticAccountId(ownRowAccounts.receiver),
    title: null,
    body_json: input.bodyJson ? input.bodyJson(marker) : plainBody,
    body_text: text,
    is_anonymous: input.nickname !== undefined,
    anonymous_nickname: input.nickname ?? null,
    status: "published",
    created_at: new Date().toISOString(),
  });
  requireWritten(kudo.error, "a kudos row");
  const hashtag = await client.from("kudo_hashtags").insert({ kudo_id: id, hashtag_id: input.hashtagId });
  requireWritten(hashtag.error, "the hashtag of a kudos row");
  return { id, marker };
}

/** Removes rows by id. Their hashtags and hearts go with them. */
export async function removeOwnKudos(ids: readonly string[]): Promise<void> {
  if (ids.length === 0) {
    return;
  }
  const { error } = await localServiceRoleClient().from("kudos").delete().in("id", [...ids]);
  requireWritten(error, "the removal of the rows of a board test");
}

/**
 * Removes board test rows a stopped run left behind. A row younger than
 * fifteen minutes may belong to a test running on the other worker and stays.
 */
export async function removeStaleOwnKudos(): Promise<void> {
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60_000).toISOString();
  const { error } = await localServiceRoleClient()
    .from("kudos")
    .delete()
    .like("body_text", `${everyBoardTestRow}%`)
    .lt("created_at", fifteenMinutesAgo);
  requireWritten(error, "the removal of old rows of the board tests");
}

export async function heartRowsOf(kudoId: string, userId: string): Promise<number> {
  const { count, error } = await localServiceRoleClient()
    .from("kudo_hearts")
    .select("kudo_id", { count: "exact", head: true })
    .eq("kudo_id", kudoId)
    .eq("user_id", userId);
  if (error || typeof count !== "number") {
    throw new Error("Board test setup could not count the hearts of a kudos row.");
  }
  return count;
}
