import { z } from "zod";

import { syntheticAccounts } from "../../fixtures/synthetic-accounts";
import { localServiceRoleClient } from "./local-service-role-client";

// The Node side of the compose tests: who the seeded people are, what a send
// stored, and the removal of what a test created. Everything goes through the
// service role on the local stack and nothing here reaches the page.

const imageBucket = "kudo-images";

/**
 * Account numbers of the compose tests. Only the two senders sign in. The seed
 * gives none of the four a kudos received, a box, a prize or a star level, and
 * no fixture states a number for them. `boardSender` sends from the spec that
 * watches its own counter and from nowhere else.
 */
export const composeAccounts = { sender: 33, recipient: 34, boardSender: 35, boardRecipient: 36 } as const;

export type SeededSunner = { id: string; email: string; fullName: string; avatarPath: string };

const profileRows = z.array(z.object({ id: z.string(), full_name: z.string(), avatar_path: z.string() }));

const cardRows = z.array(
  z.object({
    id: z.string(),
    sender_id: z.string().nullable(),
    receiver_id: z.string(),
    title: z.string().nullable(),
    body_json: z.unknown(),
    body_text: z.string(),
    is_anonymous: z.boolean(),
    anonymous_nickname: z.string().nullable(),
    hashtag_ids: z.array(z.number()),
    image_paths: z.array(z.string()),
  }),
);

export type StoredKudo = z.infer<typeof cardRows>[number];

function rowsOrThrow<Row>(what: string, result: { data: Row[] | null; error: { message: string } | null }): Row[] {
  if (result.error) {
    throw new Error(`Could not read ${what}: ${result.error.message}`);
  }
  return result.data ?? [];
}

/** The seeded user accounts with the names the seed gave them, in account order. */
export async function seededSunners(): Promise<SeededSunner[]> {
  const result = await localServiceRoleClient().from("profiles").select("id, full_name, avatar_path");
  const rows = profileRows.parse(rowsOrThrow("profiles", result));
  return syntheticAccounts
    .filter((account) => account.role === "user")
    .map((account) => {
      const row = rows.find((candidate) => candidate.id === account.id);
      if (!row) {
        throw new Error(`${account.email} has no profile. Run the local reset first.`);
      }
      return { id: account.id, email: account.email, fullName: row.full_name, avatarPath: row.avatar_path };
    });
}

export async function seededSunner(accountNumber: number): Promise<SeededSunner> {
  return (await seededSunners())[accountNumber - 1];
}

/** The same folding as the search: no diacritics, "đ" as "d", lower case. */
export function withoutDiacritics(text: string): string {
  const combiningMarks = new RegExp(`[${String.fromCharCode(0x0300)}-${String.fromCharCode(0x036f)}]`, "g");
  return text.toLowerCase().normalize("NFD").replace(combiningMarks, "").replace(/đ/g, "d");
}

export async function hashtagNamesInDatabase(): Promise<string[]> {
  const result = await localServiceRoleClient().from("hashtags").select("id, name").order("id", { ascending: true });
  return z.array(z.object({ name: z.string() })).parse(rowsOrThrow("hashtags", result)).map((row) => row.name);
}

/** An empty marker would match every kudos, and `removeKudos` would then delete them all. */
function bodyTextHolds(marker: string): string {
  if (marker.trim() === "") {
    throw new Error("A compose test asked for kudos without a marker. Nothing was read or removed.");
  }
  return `%${marker}%`;
}

async function removeFiles(paths: string[]): Promise<void> {
  if (paths.length === 0) {
    return;
  }
  const { error } = await localServiceRoleClient().storage.from(imageBucket).remove(paths);
  if (error) {
    throw new Error(`Could not remove the image files of a test: ${error.message}`);
  }
}

/** What the view `kudo_cards` shows of the kudos whose text holds the marker. */
export async function storedKudos(marker: string): Promise<StoredKudo[]> {
  const result = await localServiceRoleClient()
    .from("kudo_cards")
    .select(
      "id, sender_id, receiver_id, title, body_json, body_text, is_anonymous, anonymous_nickname, hashtag_ids, image_paths",
    )
    .like("body_text", bodyTextHolds(marker));
  return cardRows.parse(rowsOrThrow("kudo_cards", result));
}

/** Ids in the table itself, which also holds a row that no view would show. */
export async function storedKudoIds(marker: string): Promise<string[]> {
  const result = await localServiceRoleClient().from("kudos").select("id").like("body_text", bodyTextHolds(marker));
  return z.array(z.object({ id: z.string() })).parse(rowsOrThrow("kudos", result)).map((row) => row.id);
}

/** Removes the kudos of one test with their hashtag rows, image rows and image files. */
export async function removeKudos(marker: string): Promise<void> {
  const client = localServiceRoleClient();
  const ids = await storedKudoIds(marker);
  if (ids.length === 0) {
    return;
  }
  const images = await client.from("kudo_images").select("storage_path").in("kudo_id", ids);
  const paths = z
    .array(z.object({ storage_path: z.string() }))
    .parse(rowsOrThrow("kudo_images", images))
    .map((row) => row.storage_path);
  await removeFiles(paths);
  // The hashtag and image rows go with their kudos (on delete cascade).
  const { error } = await client.from("kudos").delete().in("id", ids);
  if (error) {
    throw new Error(`Could not remove the kudos of a test: ${error.message}`);
  }
}

/** Paths of the files in one account's folder of the image bucket. */
export async function imageFilesOf(ownerId: string): Promise<string[]> {
  const { data, error } = await localServiceRoleClient().storage.from(imageBucket).list(ownerId, { limit: 100 });
  if (error) {
    throw new Error(`Could not list the image folder: ${error.message}`);
  }
  return (data ?? []).filter((file) => !file.name.startsWith(".")).map((file) => `${ownerId}/${file.name}`);
}

/** The byte size of a stored file, or null when the bucket holds no such file. */
export async function storedImageSize(path: string): Promise<number | null> {
  const { data, error } = await localServiceRoleClient().storage.from(imageBucket).download(path);
  return error || !data ? null : data.size;
}

export async function removeImageFilesOf(ownerId: string): Promise<void> {
  await removeFiles(await imageFilesOf(ownerId));
}
