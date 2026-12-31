import { describe, expect, it } from "vitest";

import { detectImageType } from "./validate-image-file";

const encoder = new TextEncoder();

const bytesOf = (prefix: ArrayLike<number>, length = 64): Uint8Array<ArrayBuffer> => {
  const bytes = new Uint8Array(new ArrayBuffer(length));
  bytes.set(prefix);
  return bytes;
};

const pngStart = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const jpegStart = [0xff, 0xd8, 0xff, 0xe0];
const webpStart = [...encoder.encode("RIFF"), 0x24, 0x00, 0x00, 0x00, ...encoder.encode("WEBP")];
const wavStart = [...encoder.encode("RIFF"), 0x24, 0x00, 0x00, 0x00, ...encoder.encode("WAVE")];

const png = bytesOf(pngStart);
const jpeg = bytesOf(jpegStart);
const webp = bytesOf(webpStart);
const gif = bytesOf(encoder.encode("GIF89a"));
const svg = encoder.encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
const html = encoder.encode("<!DOCTYPE html><html><body></body></html>");
const text = encoder.encode("Plain text, not an image.");
const wav = bytesOf(wavStart);
const shortPng = bytesOf(pngStart.slice(0, 7), 7);
const empty = bytesOf([], 0);

describe("detectImageType (AC-S-06)", () => {
  it.each([
    ["PNG", png, "image/png"],
    ["JPEG", jpeg, "image/jpeg"],
    ["WebP", webp, "image/webp"],
  ])("reads the leading bytes of a %s file", (_label, bytes, type) => {
    expect(detectImageType(bytes)).toBe(type);
  });

  it.each([
    ["a GIF", gif],
    ["SVG markup", svg],
    ["an HTML page", html],
    ["plain text", text],
    ["a WAV sound, a RIFF file without WEBP", wav],
    ["a PNG signature cut short", shortPng],
    ["an empty file", empty],
  ])("reads %s as no image, and still reads a real PNG", (_label, bytes) => {
    expect(detectImageType(bytes)).toBeNull();
    expect(detectImageType(png)).toBe("image/png");
  });
});
