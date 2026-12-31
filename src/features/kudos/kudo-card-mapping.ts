import { z } from "zod";

import type { KudoCard, KudoPerson } from "./kudo-card-types";
import { canonicalUuidPattern } from "./kudo-feed-cursor";

const uuid = z.string().regex(canonicalUuidPattern);

// One row of the view `kudo_cards`. The view types its computed columns as nullable.
export const kudoCardRowSchema = z.object({
  id: uuid,
  status: z.enum(["published", "hidden"]),
  is_anonymous: z.boolean(),
  anonymous_nickname: z.string().nullable(),
  title: z.string().nullable(),
  body_text: z.string(),
  body_json: z.unknown(),
  created_at: z.string(),
  sender_id: uuid.nullable(),
  sender_name: z.string().nullable(),
  sender_avatar_path: z.string().nullable(),
  sender_department_code: z.string().nullable(),
  receiver_id: uuid,
  receiver_name: z.string(),
  receiver_avatar_path: z.string(),
  receiver_department_code: z.string(),
  hashtag_ids: z.array(z.number()).nullable(),
  image_paths: z.array(z.string()).nullable(),
  heart_count: z.number().nullable(),
  hearted_by_viewer: z.boolean().nullable(),
});

export type KudoCardRow = z.infer<typeof kudoCardRowSchema>;

// The select list is the schema's own keys, so a column cannot be read without being checked.
export const kudoCardColumns = Object.keys(kudoCardRowSchema.shape).join(", ");

/**
 * The profiles whose star level a set of cards shows. The sender of an
 * anonymous kudos is left out, so that id is not sent in any later query.
 */
export function profileIdsOnCards(rows: readonly KudoCardRow[]): string[] {
  const ids = new Set<string>();
  for (const row of rows) {
    ids.add(row.receiver_id);
    if (!row.is_anonymous && row.sender_id !== null) {
      ids.add(row.sender_id);
    }
  }
  return [...ids];
}

function senderOf(row: KudoCardRow, starLevels: ReadonlyMap<string, number>): KudoPerson | null {
  const { sender_id: id, sender_name: name, sender_avatar_path: avatarUrl, sender_department_code: departmentCode } = row;
  if (id === null || name === null || avatarUrl === null || departmentCode === null) {
    return null;
  }
  return { id, name, avatarUrl, departmentCode, starLevel: starLevels.get(id) ?? 0 };
}

/**
 * The card one viewer receives. For an anonymous kudos the sender and the
 * image paths are dropped here whatever the row holds, for every viewer, the
 * sender included (provisional, D-112, D-121 and D-134). `canHeart` is worked
 * out from the row before that, and says nothing to anyone but the sender.
 */
export function toKudoCard(row: KudoCardRow, viewerId: string, starLevels: ReadonlyMap<string, number>): KudoCard {
  return {
    id: row.id,
    status: row.status,
    title: row.title,
    bodyText: row.body_text,
    bodyJson: row.body_json,
    createdAt: row.created_at,
    isAnonymous: row.is_anonymous,
    anonymousNickname: row.is_anonymous ? row.anonymous_nickname : null,
    sender: row.is_anonymous ? null : senderOf(row, starLevels),
    receiver: {
      id: row.receiver_id,
      name: row.receiver_name,
      avatarUrl: row.receiver_avatar_path,
      departmentCode: row.receiver_department_code,
      starLevel: starLevels.get(row.receiver_id) ?? 0,
    },
    hashtagIds: row.hashtag_ids ?? [],
    imagePaths: row.is_anonymous ? [] : (row.image_paths ?? []),
    heartCount: row.heart_count ?? 0,
    heartedByViewer: row.hearted_by_viewer === true,
    canHeart: row.status === "published" && row.sender_id !== viewerId,
  };
}
