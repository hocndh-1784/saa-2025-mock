import { describe, expect, it } from "vitest";

import { syntheticAccountId } from "../../../tests/fixtures/synthetic-accounts";
import { sendKudo } from "./send-kudo";
import type { SendKudoInput } from "./send-kudo-schema";
import { createFakeKudoClient } from "./support/fake-kudo-client";

const caller = syntheticAccountId(3);
const sessionOther = syntheticAccountId(9);
const receiver = syntheticAccountId(6);
const kudoUuid = "00000000-0000-4000-9000-000000000021";

const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });

const validInput: SendKudoInput = {
  receiverId: receiver,
  title: null,
  body: { type: "doc", content: [paragraph("Thanks")] },
  hashtagIds: [1],
  imagePaths: [],
  isAnonymous: false,
  nickname: null,
};

// The names send_kudo raises, each with the message equal to the name.
const databaseRefusals = [
  "profile_required",
  "recipient_required",
  "unknown_recipient",
  "cannot_send_to_self",
  "body_required",
  "body_too_long",
  "title_too_long",
  "nickname_too_long",
  "hashtag_required",
  "too_many_hashtags",
  "unknown_hashtag",
  "too_many_images",
  "image_path_not_owned",
  "anonymous_images_not_supported",
];

const malformedInputs: Array<[string, unknown]> = [
  ["a senderId key", { ...validInput, senderId: caller }],
  ["a sender_id key", { ...validInput, sender_id: caller }],
  ["a bodyText key", { ...validInput, bodyText: "typed by the client" }],
  ["a receiver that is not a uuid", { ...validInput, receiverId: "not-a-uuid" }],
  ["a hashtag id of 0", { ...validInput, hashtagIds: [0] }],
  ["a hashtag id that is not whole", { ...validInput, hashtagIds: [1.5] }],
];

// A document nested far deeper than the rich-text schema allows.
function deeplyNested(depth: number): unknown {
  let node: unknown = paragraph("deep");
  for (let level = 0; level < depth; level += 1) {
    node = { type: "blockquote", content: [node] };
  }
  return { type: "doc", content: [node] };
}

const refusedBodies: Array<[string, unknown]> = [
  ["a script node", { type: "doc", content: [{ type: "script", content: [{ type: "text", text: "alert(1)" }] }] }],
  [
    "a javascript link",
    {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "tap", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }],
        },
      ],
    },
  ],
  ["an unknown mark", { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "tap", marks: [{ type: "blink" }] }] }] }],
  ["a document nested far too deep", deeplyNested(40)],
];

describe("sendKudo answers not_signed_in without a database call", () => {
  it("asks the auth server and refuses, even when the session cookie holds a user", async () => {
    const fake = createFakeKudoClient({ user: null, sessionUser: { id: caller } });

    const result = await sendKudo(fake.client, validInput);

    expect(result).toEqual({ ok: false, error: "not_signed_in" });
    expect(fake.calls.getUser, "the auth server was asked").toBeGreaterThan(0);
    expect(fake.calls.rpc).toEqual([]);
    expect(fake.calls.from).toEqual([]);
    expect(fake.calls.storage).toEqual([]);
  });
});

describe("sendKudo maps database failures", () => {
  it("maps an unexpected error to unexpected, without its message or SQLSTATE", async () => {
    const fake = createFakeKudoClient({
      user: { id: caller },
      rpc: { error: { message: "relation secret_table does not exist", code: "42P01" } },
    });

    const result = await sendKudo(fake.client, validInput);

    expect(result).toEqual({ ok: false, error: "unexpected" });
    expect(JSON.stringify(result)).not.toContain("secret_table");
    expect(JSON.stringify(result)).not.toContain("42P01");
    expect(fake.calls.rpc.map((call) => call.name)).toEqual(["send_kudo"]);
  });

  it.each(databaseRefusals)("maps the database refusal %s to its code", async (name) => {
    const fake = createFakeKudoClient({ user: { id: caller }, rpc: { error: { message: name, code: "P0001" } } });

    expect(await sendKudo(fake.client, validInput)).toEqual({ ok: false, error: name });
    expect(fake.calls.rpc.map((call) => call.name)).toEqual(["send_kudo"]);
  });
});

describe("sendKudo stores through send_kudo as the verified user", () => {
  it("passes the receiver to send_kudo and never the session user's id", async () => {
    const fake = createFakeKudoClient({
      user: { id: caller },
      sessionUser: { id: sessionOther },
      rpc: { data: kudoUuid },
    });

    expect(await sendKudo(fake.client, validInput)).toEqual({ ok: true, data: { kudoId: kudoUuid } });
    expect(fake.calls.rpc.map((call) => call.name), "one call to send_kudo").toEqual(["send_kudo"]);
    const sent = JSON.stringify(fake.calls.rpc[0]?.args);
    expect(sent, "the receiver is passed").toContain(receiver);
    expect(sent, "the caller's id is not passed as an argument").not.toContain(caller);
    expect(sent, "the session user is never read").not.toContain(sessionOther);
    expect(fake.calls.getSession, "the session is never read").toBe(0);
  });
});

describe("sendKudo refuses malformed input with invalid_input and no client call", () => {
  it.each(malformedInputs)("refuses %s", async (_label, input) => {
    const fake = createFakeKudoClient({ user: { id: caller }, rpc: { data: kudoUuid } });

    expect(await sendKudo(fake.client, input)).toEqual({ ok: false, error: "invalid_input" });
    expect(fake.calls.rpc).toEqual([]);
    expect(fake.calls.from).toEqual([]);
    expect(fake.calls.storage).toEqual([]);
  });
});

describe("sendKudo refuses a body the rich-text schema refuses, before any database call", () => {
  it.each(refusedBodies)("refuses %s with body_not_allowed", async (_label, body) => {
    const fake = createFakeKudoClient({ user: { id: caller }, rpc: { data: kudoUuid } });

    expect(await sendKudo(fake.client, { ...validInput, body })).toEqual({ ok: false, error: "body_not_allowed" });
    expect(fake.calls.rpc).toEqual([]);
    expect(fake.calls.from).toEqual([]);
    expect(fake.calls.storage).toEqual([]);
  });
});
