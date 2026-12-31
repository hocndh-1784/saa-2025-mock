import { describe, expect, it } from "vitest";

import { syntheticAccountId } from "../../../tests/fixtures/synthetic-accounts";
import { parseSendKudoInput, type SendKudoInput } from "./send-kudo-schema";

const caller = syntheticAccountId(3);

const validInput: SendKudoInput = {
  receiverId: syntheticAccountId(6),
  title: null,
  body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Thanks" }] }] },
  hashtagIds: [1],
  imagePaths: [],
  isAnonymous: false,
  nickname: null,
};

// Postgres text holds neither U+0000 nor half of a surrogate pair. Such a value
// would pass the length rules and then fail inside send_kudo as an unexpected error.
const unstorable: Array<[string, string]> = [
  ["a NUL character", "a\u0000b"],
  ["a lone surrogate", "a\ud800b"],
];

describe("parseSendKudoInput refuses plain text the database cannot store", () => {
  it("accepts the control input these rows are built from", () => {
    expect(parseSendKudoInput(validInput, caller).ok).toBe(true);
    expect(parseSendKudoInput({ ...validInput, title: "Thanks 🎉" }, caller).ok).toBe(true);
  });

  it.each(unstorable)("refuses a title holding %s as invalid_input", (_label, text) => {
    expect(parseSendKudoInput({ ...validInput, title: text }, caller)).toEqual({ ok: false, code: "invalid_input" });
  });

  it.each(unstorable)("refuses a nickname holding %s as invalid_input", (_label, text) => {
    const input = { ...validInput, isAnonymous: true, nickname: text };

    expect(parseSendKudoInput(input, caller)).toEqual({ ok: false, code: "invalid_input" });
  });

  it.each(unstorable)("refuses an image path holding %s as invalid_input", (_label, text) => {
    const input = { ...validInput, imagePaths: [`${caller}/${text}.png`] };

    expect(parseSendKudoInput(input, caller)).toEqual({ ok: false, code: "invalid_input" });
  });
});
