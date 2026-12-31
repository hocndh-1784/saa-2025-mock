import { crc32, deflateSync } from "node:zlib";

// Pictures for the compose tests are built here in memory, so a test attaches
// no file from disk and no photograph. The rule that judges them is
// src/features/kudos/validate-image-file.ts: PNG signature in the leading
// bytes, a declared type of image/png, not empty, at most 5,242,880 bytes.

export type GeneratedFile = { name: string; mimeType: string; buffer: Buffer };

export const serverActionDefaultBodyLimit = 1_048_576;
export const imageMaxBytes = 5_242_880;

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const bytesPerPixel = 3;

function pngChunk(type: string, data: Buffer): Buffer {
  const typeAndData = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, checksum]);
}

/**
 * A valid PNG of one grey shade. The pixel rows are stored without
 * compression, so the file size follows the width and height directly.
 */
export function buildSyntheticPng(width: number, height: number, shade: number): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bits per channel
  header[9] = 2; // colour type: red, green, blue

  const rowLength = 1 + width * bytesPerPixel;
  const rows = Buffer.alloc(rowLength * height, shade);
  for (let row = 0; row < height; row += 1) {
    rows[row * rowLength] = 0; // filter type of the row: none
  }

  return Buffer.concat([
    pngSignature,
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(rows, { level: 0 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

const pngFile = (name: string, buffer: Buffer): GeneratedFile => ({ name, mimeType: "image/png", buffer });

/** Small pictures of five different widths, so each one has its own byte size. */
export const smallPng = (index: number): GeneratedFile =>
  pngFile(`synthetic-e2e-image-${index + 1}.png`, buildSyntheticPng(24 + index * 8, 16, 40 + index * 40));

const chunkOverhead = 12; // length, type and checksum of a chunk

/** The same picture with a text chunk of filler before its end chunk, so the file has exactly `bytes` bytes. */
function paddedTo(bytes: number, png: Buffer): Buffer {
  // A text chunk is a keyword, one zero byte, then the text.
  const keyword = Buffer.concat([Buffer.from("Comment", "latin1"), Buffer.alloc(1)]);
  const fillerLength = bytes - png.length - chunkOverhead - keyword.length;
  if (fillerLength < 0) {
    throw new Error(`A picture of ${png.length} bytes cannot be padded to ${bytes} bytes.`);
  }
  const endChunkStart = png.length - chunkOverhead;
  const filler = pngChunk("tEXt", Buffer.concat([keyword, Buffer.alloc(fillerLength, "s")]));
  return Buffer.concat([png.subarray(0, endChunkStart), filler, png.subarray(endChunkStart)]);
}

/** A legal picture just under the image limit: 2,880 bytes below 5,242,880. */
export const nearLimitPngBytes = 5_240_000;

/** Its 1300 by 1330 pixels take 5,188,330 bytes of rows; the filler brings the file to exactly `nearLimitPngBytes`. */
export const pngJustUnderTheImageLimit = (): GeneratedFile =>
  pngFile("synthetic-e2e-just-under-the-limit.png", paddedTo(nearLimitPngBytes, buildSyntheticPng(1300, 1330, 96)));

/** About 5.4 MB: above the image limit of 5,242,880 bytes. */
export const pngAboveTheImageLimit = (): GeneratedFile =>
  pngFile("synthetic-e2e-above-the-limit.png", buildSyntheticPng(1400, 1300, 160));

export const textNamedAsPng = (): GeneratedFile =>
  pngFile("synthetic-e2e-not-an-image.png", Buffer.from("Synthetic e2e text. These bytes are not an image."));
