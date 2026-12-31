import { z } from "zod";

import type { KudoValidationCode } from "./kudo-validation-codes";
import { kudoBodySchema } from "./rich-text/kudo-body-schema";
import { kudoBodyToPlainText } from "./rich-text/kudo-body-to-plain-text";
import { isStorableText } from "./rich-text/storable-text";

export const sendKudoLimits = {
  titleMaxLength: 100,
  nicknameMaxLength: 50,
  bodyTextMaxLength: 5000,
  hashtagsMin: 1,
  hashtagsMax: 5,
  imagesMax: 5,
  imagePathMaxLength: 300,
} as const;

export type SendKudoInput = {
  receiverId: string;
  title: string | null;
  body: unknown;
  hashtagIds: number[];
  imagePaths: string[];
  isAnonymous: boolean;
  nickname: string | null;
};

export type SendKudoValue = {
  receiverId: string;
  title: string | null;
  body: Readonly<Record<string, unknown>>;
  bodyText: string;
  hashtagIds: number[];
  imagePaths: string[];
  isAnonymous: boolean;
  nickname: string | null;
};

export type SendKudoParseResult =
  | { ok: true; value: SendKudoValue }
  | { ok: false; code: KudoValidationCode | "invalid_input" };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const postgresIntegerMax = 2147483647;

const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const storableText = z.string().refine(isStorableText);

const sendKudoShape = z.strictObject({
  receiverId: z.union([z.literal(""), z.string().regex(uuidPattern)]).nullable(),
  title: storableText.nullable(),
  body: z.custom<Record<string, unknown>>(isPlainRecord).nullable(),
  hashtagIds: z.array(z.number().int().positive().max(postgresIntegerMax)),
  imagePaths: z.array(storableText),
  isAnonymous: z.boolean(),
  nickname: storableText.nullable(),
});

// Counts code points, as char_length does in the database.
const characterCount = (text: string) => Array.from(text).length;

function trimmedOrNull(text: string | null): string | null {
  const trimmed = text?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

function isOwnImagePath(path: string, callerId: string): boolean {
  const ownFolder = `${callerId}/`;
  if (!path.startsWith(ownFolder) || characterCount(path) > sendKudoLimits.imagePathMaxLength) {
    return false;
  }
  const fileName = path.slice(ownFolder.length);
  return fileName !== "" && fileName !== "." && fileName !== ".." && !fileName.includes("/");
}

// The rich-text schema refuses a document with no blocks. To the sender that is
// a missing message, as in send_kudo, and not a formatting problem.
function isEmptyDocument(body: Record<string, unknown>): boolean {
  return (
    Object.keys(body).length === 2 && body.type === "doc" && Array.isArray(body.content) && body.content.length === 0
  );
}

const refuse = (code: KudoValidationCode | "invalid_input"): SendKudoParseResult => ({ ok: false, code });

export function parseSendKudoInput(input: unknown, callerId: string): SendKudoParseResult {
  const shape = sendKudoShape.safeParse(input);
  if (!shape.success) {
    return refuse("invalid_input");
  }
  const { receiverId, isAnonymous, imagePaths } = shape.data;
  const title = trimmedOrNull(shape.data.title);
  const nickname = trimmedOrNull(shape.data.nickname);
  if (nickname !== null && !isAnonymous) {
    return refuse("invalid_input");
  }

  if (receiverId === null || receiverId === "") {
    return refuse("recipient_required");
  }
  if (receiverId.toLowerCase() === callerId.toLowerCase()) {
    return refuse("cannot_send_to_self");
  }

  if (shape.data.body === null) {
    return refuse("body_required");
  }
  const body = kudoBodySchema.safeParse(shape.data.body);
  if (!body.success) {
    return refuse(isEmptyDocument(shape.data.body) ? "body_required" : "body_not_allowed");
  }
  const bodyText = kudoBodyToPlainText(body.data);
  if (bodyText.trim() === "") {
    return refuse("body_required");
  }
  if (characterCount(bodyText) > sendKudoLimits.bodyTextMaxLength) {
    return refuse("body_too_long");
  }

  if (title !== null && characterCount(title) > sendKudoLimits.titleMaxLength) {
    return refuse("title_too_long");
  }
  if (nickname !== null && characterCount(nickname) > sendKudoLimits.nicknameMaxLength) {
    return refuse("nickname_too_long");
  }

  const hashtagIds = [...new Set(shape.data.hashtagIds)];
  if (hashtagIds.length < sendKudoLimits.hashtagsMin) {
    return refuse("hashtag_required");
  }
  if (hashtagIds.length > sendKudoLimits.hashtagsMax) {
    return refuse("too_many_hashtags");
  }

  if (imagePaths.length > sendKudoLimits.imagesMax) {
    return refuse("too_many_images");
  }
  if (isAnonymous && imagePaths.length > 0) {
    return refuse("anonymous_images_not_supported");
  }
  if (!imagePaths.every((path) => isOwnImagePath(path, callerId))) {
    return refuse("image_path_not_owned");
  }

  return {
    ok: true,
    value: { receiverId, title, body: body.data, bodyText, hashtagIds, imagePaths, isAnonymous, nickname },
  };
}
