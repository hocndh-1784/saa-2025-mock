import { describe, expect, it } from "vitest";

import { validateImageFile } from "./validate-image-file";

const encoder = new TextEncoder();

const bytesOf = (prefix: ArrayLike<number>, length = 64): Uint8Array<ArrayBuffer> => {
  const bytes = new Uint8Array(new ArrayBuffer(length));
  bytes.set(prefix);
  return bytes;
};

const fileOf = (bytes: Uint8Array, type: string) => new File([bytes.slice()], "upload", { type });

const pngStart = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const jpegStart = [0xff, 0xd8, 0xff, 0xe0];
const webpStart = [...encoder.encode("RIFF"), 0x24, 0x00, 0x00, 0x00, ...encoder.encode("WEBP")];

const png = bytesOf(pngStart);
const jpeg = bytesOf(jpegStart);
const webp = bytesOf(webpStart);
const gif = bytesOf(encoder.encode("GIF89a"));
const svg = encoder.encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
const html = encoder.encode("<!DOCTYPE html><html><body></body></html>");
const text = encoder.encode("Plain text, not an image.");

const refusedAs = (code: string) => ({ ok: false, code });
const acceptedAs = (type: string) => ({ ok: true, type });

describe("validateImageFile content and declared type (AC-S-06, KC-7)", () => {
  it.each([
    ["image/png", png],
    ["image/jpeg", jpeg],
    ["image/webp", webp],
  ])("accepts a real %s file", async (type, bytes) => {
    await expect(validateImageFile(fileOf(bytes, type))).resolves.toEqual(acceptedAs(type));
  });

  it.each([
    ["a GIF", gif],
    ["SVG markup", svg],
    ["an HTML page", html],
    ["plain text", text],
  ])("refuses %s declared as image/png", async (_label, bytes) => {
    await expect(validateImageFile(fileOf(bytes, "image/png"))).resolves.toEqual(refusedAs("image_type_not_allowed"));
    await expect(validateImageFile(fileOf(png, "image/png"))).resolves.toEqual(acceptedAs("image/png"));
  });

  it("refuses a PNG declared as image/jpeg", async () => {
    await expect(validateImageFile(fileOf(png, "image/jpeg"))).resolves.toEqual(refusedAs("image_type_not_allowed"));
    await expect(validateImageFile(fileOf(png, "image/png"))).resolves.toEqual(acceptedAs("image/png"));
  });

  // Provisional: stricter than AC-S-06, since some browsers send no declared type. Revisit if honest uploads are refused.
  it.each(["image/gif", "image/svg+xml", "image/jpg", ""])(
    "refuses a real PNG declared as %j, a type outside the three",
    async (declared) => {
      await expect(validateImageFile(fileOf(png, declared))).resolves.toEqual(refusedAs("image_type_not_allowed"));
      await expect(validateImageFile(fileOf(png, "image/png"))).resolves.toEqual(acceptedAs("image/png"));
    },
  );
});
