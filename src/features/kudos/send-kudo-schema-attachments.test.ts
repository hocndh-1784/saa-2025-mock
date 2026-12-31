import { describe, expect, it } from "vitest";

import { parseSendKudoInput } from "./send-kudo-schema";

const CALLER = "00000000-0000-4000-8000-000000000001";
const RECEIVER = "00000000-0000-4000-8000-000000000002";
const OTHER = "00000000-0000-4000-8000-000000000003";

const doc = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
const ownPath = (name: string) => `${CALLER}/${name}`;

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

describe("parseSendKudoInput hashtags (AC-S-04, KC-6, A-15)", () => {
  it("refuses zero hashtags as hashtag_required", () => {
    refusedWith({ ...base, hashtagIds: [] }, "hashtag_required");
  });

  it("accepts one and five hashtags", () => {
    expect(parseSendKudoInput({ ...base, hashtagIds: [1] }, CALLER)).toMatchObject({
      ok: true,
      value: { hashtagIds: [1] },
    });
    expect(parseSendKudoInput({ ...base, hashtagIds: [1, 2, 3, 4, 5] }, CALLER)).toMatchObject({
      ok: true,
      value: { hashtagIds: [1, 2, 3, 4, 5] },
    });
  });

  it("refuses six different hashtags as too_many_hashtags", () => {
    refusedWith({ ...base, hashtagIds: [1, 2, 3, 4, 5, 6] }, "too_many_hashtags");
  });

  it("counts a repeated hashtag once", () => {
    expect(parseSendKudoInput({ ...base, hashtagIds: [1, 1] }, CALLER)).toMatchObject({
      ok: true,
      value: { hashtagIds: [1] },
    });
    expect(parseSendKudoInput({ ...base, hashtagIds: [1, 2, 3, 4, 5, 5, 5] }, CALLER)).toMatchObject({
      ok: true,
      value: { hashtagIds: [1, 2, 3, 4, 5] },
    });
    refusedWith({ ...base, hashtagIds: [1, 2, 3, 4, 5, 6, 6] }, "too_many_hashtags");
  });

  it.each([
    ["zero", [0]],
    ["a negative id", [-1]],
    ["a fraction", [1.5]],
    ["a text id", ["1"]],
  ])("refuses a hashtag id that is %s as invalid_input", (_label, hashtagIds) => {
    refusedWith({ ...base, hashtagIds }, "invalid_input");
  });
});

describe("parseSendKudoInput images (AC-S-04, KC-7, A-16)", () => {
  const fiveImages = ["1", "2", "3", "4", "5"].map((index) => ownPath(`${index}.png`));

  it("accepts five images in the caller's own folder", () => {
    expect(parseSendKudoInput({ ...base, imagePaths: fiveImages }, CALLER)).toMatchObject({
      ok: true,
      value: { imagePaths: fiveImages },
    });
  });

  it("refuses six images as too_many_images", () => {
    refusedWith({ ...base, imagePaths: [...fiveImages, ownPath("6.png")] }, "too_many_images");
  });

  it.each([
    ["another user's folder", `${OTHER}/a.png`],
    ["a nested folder", `${CALLER}/nested/a.png`],
    ["a parent folder", `${CALLER}/..`],
    ["a current folder", `${CALLER}/.`],
    ["a climb into another folder", `${CALLER}/../${OTHER}/a.png`],
    ["no folder", "a.png"],
    ["an empty path", ""],
    ["a missing file name", `${CALLER}/`],
  ])("refuses an image path in %s as image_path_not_owned", (_label, path) => {
    refusedWith({ ...base, imagePaths: [path] }, "image_path_not_owned");
  });

  it("accepts a path of 300 characters and refuses one of 301", () => {
    const longest = ownPath("a".repeat(263));
    expect(longest).toHaveLength(300);
    expect(parseSendKudoInput({ ...base, imagePaths: [longest] }, CALLER)).toMatchObject({
      ok: true,
      value: { imagePaths: [longest] },
    });
    refusedWith({ ...base, imagePaths: [ownPath("a".repeat(264))] }, "image_path_not_owned");
  });

  // Provisional local default (D-112, D-121), not approved product behaviour.
  it("refuses an image on an anonymous kudos as anonymous_images_not_supported", () => {
    refusedWith({ ...base, isAnonymous: true, imagePaths: [ownPath("a.png")] }, "anonymous_images_not_supported");
    expect(parseSendKudoInput({ ...base, isAnonymous: true, imagePaths: [] }, CALLER)).toMatchObject({
      ok: true,
      value: { isAnonymous: true, imagePaths: [] },
    });
  });
});
