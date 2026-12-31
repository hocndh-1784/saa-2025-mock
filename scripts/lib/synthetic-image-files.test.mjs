import { inflateSync } from "node:zlib";

import { describe, expect, it } from "vitest";

import { buildSyntheticPng, syntheticImageSize } from "./synthetic-image-files.mjs";

const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const fiveMiB = 5 * 1024 * 1024;

/** Splits a PNG into its chunks, the way a decoder walks the file. */
function chunksOf(png) {
  const chunks = [];
  for (let offset = pngSignature.length; offset < png.length; ) {
    const length = png.readUInt32BE(offset);
    chunks.push({
      type: png.toString("ascii", offset + 4, offset + 8),
      data: png.subarray(offset + 8, offset + 8 + length),
      checksum: png.readUInt32BE(offset + 8 + length),
    });
    offset += 12 + length;
  }
  return chunks;
}

describe("buildSyntheticPng", () => {
  it("writes a PNG file: the signature, then a header, the pixels and the end", () => {
    const png = buildSyntheticPng(10, 0);

    expect([...png.subarray(0, pngSignature.length)]).toEqual(pngSignature);
    expect(chunksOf(png).map((chunk) => chunk.type)).toEqual(["IHDR", "IDAT", "IEND"]);
  });

  it("states its size and colour type in the header, with the checksum of an empty end chunk", () => {
    const [header, , end] = chunksOf(buildSyntheticPng(10, 0));

    expect(header.data.readUInt32BE(0)).toBe(syntheticImageSize.width);
    expect(header.data.readUInt32BE(4)).toBe(syntheticImageSize.height);
    expect([...header.data.subarray(8)]).toEqual([8, 2, 0, 0, 0]);
    expect(end.data).toHaveLength(0);
    expect(end.checksum).toBe(0xae426082);
  });

  it("holds one filter byte and three colour bytes per pixel for every row", () => {
    const [, pixels] = chunksOf(buildSyntheticPng(11, 3));
    const rowLength = 1 + syntheticImageSize.width * 3;
    const raw = inflateSync(pixels.data);

    expect(raw).toHaveLength(rowLength * syntheticImageSize.height);
    for (let row = 0; row < syntheticImageSize.height; row += 1) {
      expect(raw[row * rowLength]).toBe(0);
    }
    expect(new Set(raw).size).toBeGreaterThan(2);
  });

  it("gives the same file for the same kudos and position, and another file for another position", () => {
    expect(buildSyntheticPng(12, 4).equals(buildSyntheticPng(12, 4))).toBe(true);
    expect(buildSyntheticPng(12, 4).equals(buildSyntheticPng(12, 3))).toBe(false);
    expect(buildSyntheticPng(12, 4).equals(buildSyntheticPng(11, 4))).toBe(false);
  });

  it("stays far under the 5 MB limit of the bucket", () => {
    expect(buildSyntheticPng(10, 0).length).toBeLessThan(fiveMiB / 100);
  });
});
