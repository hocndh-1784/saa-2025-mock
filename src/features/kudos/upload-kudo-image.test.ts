import { describe, expect, it } from "vitest";

import { syntheticAccountId } from "../../../tests/fixtures/synthetic-accounts";
import { createFakeKudoClient } from "./support/fake-kudo-client";
import { uploadKudoImage } from "./upload-kudo-image";

const caller = syntheticAccountId(3);
const sessionOther = syntheticAccountId(9);
const maxBytes = 5_242_880;
const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// A stored path is "<verified user id>/<generated uuid>.<extension of the detected type>".
const pathOf = (extension: string) =>
  new RegExp(`^${caller}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.${extension}$`);
const pngPathPattern = pathOf("png");

const asciiCodes = (text: string): number[] => Array.from(text, (character) => character.charCodeAt(0));

function bytesOf(values: ArrayLike<number>, size = values.length): ArrayBuffer {
  const buffer = new ArrayBuffer(size);
  new Uint8Array(buffer).set(values);
  return buffer;
}

function pngOfSize(size: number): ArrayBuffer {
  return bytesOf(pngSignature, size);
}

function asciiBytes(text: string): ArrayBuffer {
  return bytesOf(asciiCodes(text));
}

function fileOf(bytes: ArrayBuffer, name: string, type: string): File {
  return new File([bytes], name, { type });
}

const svgBytes = asciiBytes('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
const gifBytes = asciiBytes("GIF89a");
const jpegBytes = bytesOf([0xff, 0xd8, 0xff, 0xe0], 64);
const webpBytes = bytesOf([...asciiCodes("RIFF"), 0, 0, 0, 0, ...asciiCodes("WEBP")], 64);

describe("uploadKudoImage answers not_signed_in without a storage call", () => {
  it("asks the auth server and refuses, even when the session cookie holds a user", async () => {
    const fake = createFakeKudoClient({ user: null, sessionUser: { id: caller } });

    const result = await uploadKudoImage(fake.client, fileOf(pngOfSize(64), "a.png", "image/png"));

    expect(result).toEqual({ ok: false, error: "not_signed_in" });
    expect(fake.calls.getUser, "the auth server was asked").toBeGreaterThan(0);
    expect(fake.calls.storage).toEqual([]);
    expect(fake.calls.rpc).toEqual([]);
  });
});

describe("uploadKudoImage stores under the verified user's folder", () => {
  it("maps a storage failure to upload_failed, without the storage message", async () => {
    const fake = createFakeKudoClient({
      user: { id: caller },
      storage: { error: { message: "bucket kudo-images internal detail" } },
    });

    const result = await uploadKudoImage(fake.client, fileOf(pngOfSize(64), "a.png", "image/png"));

    expect(result).toEqual({ ok: false, error: "upload_failed" });
    expect(JSON.stringify(result)).not.toContain("internal detail");
    expect(fake.calls.storage.map((call) => call.method)).toEqual(["upload"]);
  });

  it("names the stored file with a generated name under the verified user's folder, never the session's or the client's", async () => {
    const fake = createFakeKudoClient({ user: { id: caller }, sessionUser: { id: sessionOther } });

    const result = await uploadKudoImage(fake.client, fileOf(pngOfSize(64), "../../x.svg", "image/png"));

    expect(result).toEqual({ ok: true, data: { path: expect.stringMatching(pngPathPattern) } });
    expect(fake.calls.storage.map((call) => call.path)).toEqual([expect.stringMatching(pngPathPattern)]);
    expect(fake.calls.getSession, "the session is never read").toBe(0);
  });

  it("accepts a file of exactly 5,242,880 bytes", async () => {
    const fake = createFakeKudoClient({ user: { id: caller } });

    const result = await uploadKudoImage(fake.client, fileOf(pngOfSize(maxBytes), "limit.png", "image/png"));

    expect(result).toEqual({ ok: true, data: { path: expect.stringMatching(pngPathPattern) } });
  });
});

describe("uploadKudoImage stores JPEG and WebP under the extension of the detected type", () => {
  const detected: Array<[string, ArrayBuffer, string, RegExp]> = [
    ["JPEG", jpegBytes, "image/jpeg", pathOf("(jpg|jpeg)")],
    ["WebP", webpBytes, "image/webp", pathOf("webp")],
  ];

  it.each(detected)("stores a %s under the caller's folder with the detected extension", async (_label, bytes, type, pattern) => {
    const fake = createFakeKudoClient({ user: { id: caller }, sessionUser: { id: sessionOther } });

    expect(await uploadKudoImage(fake.client, fileOf(bytes, "picture", type))).toEqual({
      ok: true,
      data: { path: expect.stringMatching(pattern) },
    });
    expect(fake.calls.storage.map((call) => call.path)).toEqual([expect.stringMatching(pattern)]);
  });
});

describe("uploadKudoImage refuses a bad file before any storage call", () => {
  const refusedTypes: Array<[string, ArrayBuffer, string]> = [
    ["an SVG declared as image/png", svgBytes, "image/png"],
    ["a PNG declared as image/jpeg", pngOfSize(64), "image/jpeg"],
    ["a GIF declared as image/webp", gifBytes, "image/webp"],
  ];

  it.each(refusedTypes)("refuses %s with image_type_not_allowed", async (_label, bytes, type) => {
    const fake = createFakeKudoClient({ user: { id: caller } });

    expect(await uploadKudoImage(fake.client, fileOf(bytes, "a.png", type))).toEqual({
      ok: false,
      error: "image_type_not_allowed",
    });
    expect(fake.calls.storage).toEqual([]);
  });

  it("refuses an empty file with image_empty", async () => {
    const fake = createFakeKudoClient({ user: { id: caller } });

    expect(await uploadKudoImage(fake.client, fileOf(new ArrayBuffer(0), "empty.png", "image/png"))).toEqual({
      ok: false,
      error: "image_empty",
    });
    expect(fake.calls.storage).toEqual([]);
  });

  it("refuses a file of 5,242,881 bytes with image_too_large", async () => {
    const fake = createFakeKudoClient({ user: { id: caller } });

    expect(await uploadKudoImage(fake.client, fileOf(pngOfSize(maxBytes + 1), "big.png", "image/png"))).toEqual({
      ok: false,
      error: "image_too_large",
    });
    expect(fake.calls.storage).toEqual([]);
  });
});
