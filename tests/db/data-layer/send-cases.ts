import { randomUUID } from "node:crypto";

import { describe, expect, it } from "vitest";

import { getKudoFeedPage } from "../../../src/features/kudos/kudo-feed-queries";
import type { SendKudoInput } from "../../../src/features/kudos/send-kudo-schema";
import { sendKudo } from "../../../src/features/kudos/send-kudo";
import { syntheticAccountId } from "../../fixtures/synthetic-accounts";
import { imagePathsInOrder } from "../support/data-layer-oracles";
import { writtenRows } from "../support/data-layer-writes";
import { noFilters, viewerOne, writer } from "../support/data-layer-viewers";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";
import { readRows, signedInAs } from "../support/kudos-db-support";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const doc = (...paragraphs: string[]) => ({
  type: "doc",
  content: paragraphs.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })),
});
const emptyDoc = { type: "doc", content: [] };

function validInput(overrides: Partial<SendKudoInput> = {}): SendKudoInput {
  return {
    receiverId: syntheticAccountId(6),
    title: null,
    body: doc("Synthetic thanks"),
    hashtagIds: [1],
    imagePaths: [],
    isAnonymous: false,
    nickname: null,
    ...overrides,
  };
}

// The valid input with keys or value shapes the type forbids, which the server must refuse.
function unvalidated(overrides: Record<string, unknown>): Record<string, unknown> {
  return { ...validInput(), ...overrides };
}

const ownPaths = (count: number) => Array.from({ length: count }, (_, index) => `${writer.id}/extra-${index}.png`);

const malformedKeys: Array<[string, Record<string, unknown>]> = [
  ["a senderId key", { senderId: syntheticAccountId(1) }],
  ["a sender_id key", { sender_id: syntheticAccountId(1) }],
  ["a bodyText key", { bodyText: "typed by the client" }],
];

const wrongShapes: Array<[string, Record<string, unknown>]> = [
  ["a receiver that is not a uuid", { receiverId: "not-a-uuid" }],
  ["a hashtag id of 0", { hashtagIds: [0] }],
  ["a hashtag id of -1", { hashtagIds: [-1] }],
  ["a hashtag id that is not whole", { hashtagIds: [1.5] }],
  ["a hashtag id given as text", { hashtagIds: ["1"] }],
];

// Each refusal of KC-11 and its typed code.
const refusals: Array<[string, Partial<SendKudoInput>]> = [
  ["recipient_required", { receiverId: "" }],
  ["unknown_recipient", { receiverId: randomUUID() }],
  ["cannot_send_to_self", { receiverId: writer.id }],
  ["body_required", { body: emptyDoc }],
  ["body_too_long", { body: doc("b".repeat(5001)) }],
  ["title_too_long", { title: "t".repeat(101) }],
  ["nickname_too_long", { isAnonymous: true, nickname: "n".repeat(51) }],
  ["hashtag_required", { hashtagIds: [] }],
  ["too_many_hashtags", { hashtagIds: [1, 2, 3, 4, 5, 6] }],
  ["unknown_hashtag", { hashtagIds: [14] }],
  ["too_many_images", { imagePaths: ownPaths(6) }],
  ["image_path_not_owned", { imagePaths: [`${viewerOne.id}/not-mine.png`] }],
];

export function registerSendCases(getClients: () => LocalSupabaseTestClients): void {
  describe("sending a kudos stores what the server derives (AC-S-04, KC-10, KC-14)", () => {
    it("stores a valid named kudos with the caller as sender, its tags and its images in order", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, writer);
      const images = [`${writer.id}/first.png`, `${writer.id}/second.webp`];

      const result = await sendKudo(client, validInput({ hashtagIds: [2, 1], imagePaths: images }));

      expect(result.ok, "the kudos is sent").toBe(true);
      if (!result.ok) return;
      expect(result.data.kudoId).toMatch(uuidPattern);
      const [row] = await readRows(clients.serviceRole, "kudos", "sender_id, receiver_id, status, is_anonymous", {
        id: result.data.kudoId,
      });
      expect(row).toMatchObject({
        sender_id: writer.id,
        receiver_id: syntheticAccountId(6),
        status: "published",
        is_anonymous: false,
      });
      const tags = await readRows(clients.serviceRole, "kudo_hashtags", "hashtag_id", { kudo_id: result.data.kudoId });
      expect(tags.map((tag) => Number(tag.hashtag_id)).sort()).toEqual([1, 2]);
      expect(await imagePathsInOrder(clients.serviceRole, result.data.kudoId)).toEqual(images);
    });

    it("derives the stored plain text from the body on the server", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, writer);

      const result = await sendKudo(client, validInput({ body: doc("Hello there", "World again") }));

      expect(result.ok, "the kudos is sent").toBe(true);
      if (!result.ok) return;
      const [row] = await readRows(clients.serviceRole, "kudos", "body_text", { id: result.data.kudoId });
      expect(String(row.body_text)).toContain("Hello there");
      expect(String(row.body_text)).toContain("World again");
      expect(String(row.body_text)).not.toMatch(/[{}]|"type"/);
    });

    it("puts the new kudos first in the feed", async () => {
      const client = await signedInAs(getClients(), writer);

      const result = await sendKudo(client, validInput());

      expect(result.ok, "the kudos is sent").toBe(true);
      if (!result.ok) return;
      const feed = await getKudoFeedPage(client, noFilters, null);
      expect(feed.ok, "the feed is served").toBe(true);
      if (!feed.ok) return;
      expect(feed.data.items[0]?.id).toBe(result.data.kudoId);
    });

    it("stores an anonymous kudos with its nickname and the real sender", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, writer);

      const result = await sendKudo(client, validInput({ isAnonymous: true, nickname: "n".repeat(50) }));

      expect(result.ok, "the anonymous kudos is sent").toBe(true);
      if (!result.ok) return;
      const [row] = await readRows(clients.serviceRole, "kudos", "sender_id, is_anonymous, anonymous_nickname", {
        id: result.data.kudoId,
      });
      expect(row).toEqual({ sender_id: writer.id, is_anonymous: true, anonymous_nickname: "n".repeat(50) });
    });
  });

  describe("sending refuses what it must and writes nothing (AC-K-03, KC-11)", () => {
    it.each(malformedKeys)("refuses %s as invalid_input and writes nothing", async (_label, extra) => {
      const clients = getClients();
      const client = await signedInAs(clients, writer);
      const before = await writtenRows(clients);

      expect(await sendKudo(client, unvalidated(extra))).toEqual({ ok: false, error: "invalid_input" });
      expect(await writtenRows(clients)).toEqual(before);
    });

    it.each(wrongShapes)("refuses %s as invalid_input and writes nothing", async (_label, change) => {
      const clients = getClients();
      const client = await signedInAs(clients, writer);
      const before = await writtenRows(clients);

      expect(await sendKudo(client, unvalidated(change))).toEqual({ ok: false, error: "invalid_input" });
      expect(await writtenRows(clients)).toEqual(before);
    });

    it.each(refusals)("refuses with %s and writes nothing", async (code, change) => {
      const clients = getClients();
      const client = await signedInAs(clients, writer);
      const before = await writtenRows(clients);

      expect(await sendKudo(client, validInput(change))).toEqual({ ok: false, error: code });
      expect(await writtenRows(clients)).toEqual(before);
    });

    it("refuses an anonymous kudos with images as anonymous_images_not_supported (provisional, D-121)", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, writer);
      const before = await writtenRows(clients);

      const result = await sendKudo(client, validInput({ isAnonymous: true, imagePaths: [`${writer.id}/a.png`] }));

      expect(result).toEqual({ ok: false, error: "anonymous_images_not_supported" });
      expect(await writtenRows(clients)).toEqual(before);
    });

    it("answers an anonymous reader with not_signed_in and writes nothing", async () => {
      const clients = getClients();
      const before = await writtenRows(clients);

      const result = await sendKudo(clients.anon, validInput());

      expect(result).toEqual({ ok: false, error: "not_signed_in" });
      expect(await writtenRows(clients)).toEqual(before);
    });
  });
}
