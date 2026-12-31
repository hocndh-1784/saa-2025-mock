import { describe, expect, it } from "vitest";

import { validateImageFile } from "./validate-image-file";

const bytesOf = (prefix: ArrayLike<number>, length = 64): Uint8Array<ArrayBuffer> => {
  const bytes = new Uint8Array(new ArrayBuffer(length));
  bytes.set(prefix);
  return bytes;
};

const fileOf = (bytes: Uint8Array, type: string) => new File([bytes.slice()], "upload", { type });

const pngStart = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const png = bytesOf(pngStart);

const acceptedAsPng = { ok: true, type: "image/png" };

describe("validateImageFile limits (AC-S-06, KC-7, A-16)", () => {
  it("refuses an empty file as image_empty", async () => {
    await expect(validateImageFile(fileOf(bytesOf([], 0), "image/png"))).resolves.toEqual({
      ok: false,
      code: "image_empty",
    });
    await expect(validateImageFile(fileOf(png, "image/png"))).resolves.toEqual(acceptedAsPng);
  });

  it("accepts a PNG of exactly 5,242,880 bytes", async () => {
    await expect(validateImageFile(fileOf(bytesOf(pngStart, 5242880), "image/png"))).resolves.toEqual(acceptedAsPng);
  });

  it("refuses a PNG of 5,242,881 bytes as image_too_large", async () => {
    await expect(validateImageFile(fileOf(bytesOf(pngStart, 5242881), "image/png"))).resolves.toEqual({
      ok: false,
      code: "image_too_large",
    });
    await expect(validateImageFile(fileOf(png, "image/png"))).resolves.toEqual(acceptedAsPng);
  });

  it("refuses a file whose PNG signature is cut short as image_type_not_allowed", async () => {
    await expect(validateImageFile(fileOf(bytesOf(pngStart.slice(0, 7), 7), "image/png"))).resolves.toEqual({
      ok: false,
      code: "image_type_not_allowed",
    });
    await expect(validateImageFile(fileOf(png, "image/png"))).resolves.toEqual(acceptedAsPng);
  });
});
