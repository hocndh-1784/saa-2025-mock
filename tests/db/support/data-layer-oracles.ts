import type { SupabaseClient } from "@supabase/supabase-js";

import { readRows, type Row } from "./kudos-db-support";

// Expected values read straight from the tables through the service role, so
// the tests do not trust the code under test to say what the seed holds.

export async function publishedKudoIds(service: SupabaseClient): Promise<string[]> {
  return (await readRows(service, "kudos", "id", { status: "published" })).map((row) => String(row.id));
}

export async function publishedKudoIdsWithHashtag(service: SupabaseClient, hashtagId: number): Promise<string[]> {
  const tagged = new Set(
    (await readRows(service, "kudo_hashtags", "kudo_id", { hashtag_id: hashtagId })).map((row) => String(row.kudo_id)),
  );
  return (await publishedKudoIds(service)).filter((id) => tagged.has(id));
}

// Published kudos whose receiver has a profile in the department.
export async function publishedKudoIdsInDepartment(service: SupabaseClient, code: string): Promise<string[]> {
  const people = new Set(
    (await readRows(service, "profiles", "id", { department_code: code })).map((row) => String(row.id)),
  );
  const kudos = await readRows(service, "kudos", "id, receiver_id", { status: "published" });
  return kudos.filter((row) => people.has(String(row.receiver_id))).map((row) => String(row.id));
}

export async function profileOf(service: SupabaseClient, profileId: string): Promise<Row> {
  const [row] = await readRows(service, "profiles", "id, full_name, avatar_path, department_code", { id: profileId });
  return row ?? {};
}

export async function publishedReceivedCount(service: SupabaseClient, profileId: string): Promise<number> {
  return (await readRows(service, "kudos", "id", { receiver_id: profileId, status: "published" })).length;
}

// The star level the spec gives (KB-6): none below 10 received kudos, then levels 1, 2 and 3 at 10, 20 and 50.
export function starLevelFor(publishedReceived: number): number {
  if (publishedReceived >= 50) return 3;
  if (publishedReceived >= 20) return 2;
  if (publishedReceived >= 10) return 1;
  return 0;
}

export async function creditsOfHeart(service: SupabaseClient, kudoId: string, userId: string): Promise<number[]> {
  return (await readRows(service, "kudo_hearts", "credit", { kudo_id: kudoId, user_id: userId })).map((row) =>
    Number(row.credit),
  );
}

export async function imagePathsInOrder(service: SupabaseClient, kudoId: string): Promise<string[]> {
  const rows = await readRows(service, "kudo_images", "position, storage_path", { kudo_id: kudoId });
  return rows.sort((a, b) => Number(a.position) - Number(b.position)).map((row) => String(row.storage_path));
}
