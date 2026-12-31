import { describe, expect, it } from "vitest";

import { parseSendKudoInput } from "./send-kudo-schema";

const CALLER = "00000000-0000-4000-8000-000000000001";
const RECEIVER = "00000000-0000-4000-8000-000000000002";
const OTHER = "00000000-0000-4000-8000-000000000003";

const doc = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });

const base = {
  receiverId: RECEIVER,
  title: null,
  body: doc("Cảm ơn bạn"),
  hashtagIds: [1],
  imagePaths: [],
  isAnonymous: false,
  nickname: null,
};

function refusedWith(input: unknown, code: string) {
  expect(parseSendKudoInput(input, CALLER)).toEqual({ ok: false, code });
  expect(parseSendKudoInput(base, CALLER)).toMatchObject({ ok: true });
}

describe("parseSendKudoInput shape (contract 3)", () => {
  it("accepts the smallest valid kudos and returns its plain text", () => {
    expect(parseSendKudoInput(base, CALLER)).toEqual({
      ok: true,
      value: {
        receiverId: RECEIVER,
        title: null,
        body: doc("Cảm ơn bạn"),
        bodyText: "Cảm ơn bạn",
        hashtagIds: [1],
        imagePaths: [],
        isAnonymous: false,
        nickname: null,
      },
    });
  });

  it.each([
    ["senderId", { ...base, senderId: OTHER }],
    ["sender_id", { ...base, sender_id: OTHER }],
    ["bodyText", { ...base, bodyText: "Cảm ơn" }],
  ])("refuses the unknown key %s as invalid_input", (_key, input) => {
    refusedWith(input, "invalid_input");
  });

  it.each([
    ["an id that is not a uuid", { ...base, receiverId: "not-a-uuid" }],
    ["hashtags as text", { ...base, hashtagIds: "1" }],
    ["images that are not a list", { ...base, imagePaths: "a.png" }],
    ["an anonymous flag that is not a boolean", { ...base, isAnonymous: "yes" }],
    ["no input object", null],
    [
      "no hashtag key",
      { receiverId: RECEIVER, title: null, body: doc("Cảm ơn bạn"), imagePaths: [], isAnonymous: false, nickname: null },
    ],
  ])("refuses %s as invalid_input", (_label, input) => {
    refusedWith(input, "invalid_input");
  });
});

describe("parseSendKudoInput recipient and body (AC-S-04, KC-11)", () => {
  it("refuses a missing recipient as recipient_required", () => {
    refusedWith({ ...base, receiverId: null }, "recipient_required");
    refusedWith({ ...base, receiverId: "" }, "recipient_required");
  });

  it("refuses a kudos to oneself as cannot_send_to_self", () => {
    refusedWith({ ...base, receiverId: CALLER }, "cannot_send_to_self");
  });

  it("refuses a missing body as body_required", () => {
    refusedWith({ ...base, body: null }, "body_required");
  });

  it("refuses a body of spaces only as body_required", () => {
    refusedWith({ ...base, body: doc("     ") }, "body_required");
  });

  it("refuses a body that is not an object as invalid_input", () => {
    refusedWith({ ...base, body: "Cảm ơn bạn" }, "invalid_input");
  });

  it("accepts 5000 characters of plain text", () => {
    expect(parseSendKudoInput({ ...base, body: doc("a".repeat(5000)) }, CALLER)).toMatchObject({
      ok: true,
      value: { bodyText: "a".repeat(5000) },
    });
  });

  it("refuses 5001 characters of plain text as body_too_long", () => {
    refusedWith({ ...base, body: doc("a".repeat(5001)) }, "body_too_long");
  });
});

describe("parseSendKudoInput title and nickname (AC-S-04, KC-15, A-14)", () => {
  it("accepts a title of 100 characters", () => {
    expect(parseSendKudoInput({ ...base, title: "t".repeat(100) }, CALLER)).toMatchObject({
      ok: true,
      value: { title: "t".repeat(100) },
    });
  });

  it("refuses a title of 101 characters as title_too_long", () => {
    refusedWith({ ...base, title: "t".repeat(101) }, "title_too_long");
  });

  it("stores a blank title as no title", () => {
    expect(parseSendKudoInput({ ...base, title: "   " }, CALLER)).toMatchObject({
      ok: true,
      value: { title: null },
    });
  });

  it("accepts a nickname of 50 characters on an anonymous kudos", () => {
    expect(parseSendKudoInput({ ...base, isAnonymous: true, nickname: "n".repeat(50) }, CALLER)).toMatchObject({
      ok: true,
      value: { isAnonymous: true, nickname: "n".repeat(50) },
    });
  });

  it("refuses a nickname of 51 characters as nickname_too_long", () => {
    refusedWith({ ...base, isAnonymous: true, nickname: "n".repeat(51) }, "nickname_too_long");
  });

  it("refuses a nickname on a kudos that is not anonymous as invalid_input", () => {
    refusedWith({ ...base, isAnonymous: false, nickname: "Bạn" }, "invalid_input");
  });
});
