import { deflateSync } from "node:zlib";

// Pictures for the seeded kudos are drawn here, byte by byte, so the seed
// downloads nothing and holds no real photograph.
export const syntheticImageSize = { width: 320, height: 200 };

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const bytesPerPixel = 3;

const crcTable = Array.from({ length: 256 }, (_, value) => {
  let crc = value;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return crc >>> 0;
});

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, checksum]);
}

/**
 * A PNG of diagonal colour bands. The colours depend only on the two numbers,
 * so the same kudos and position always give the same file.
 *
 * @param {number} kudoNumber
 * @param {number} position
 * @returns {Buffer}
 */
export function buildSyntheticPng(kudoNumber, position) {
  const { width, height } = syntheticImageSize;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bits per channel
  header[9] = 2; // colour type: red, green, blue

  const rowLength = 1 + width * bytesPerPixel;
  const pixels = Buffer.alloc(rowLength * height);
  const base = (kudoNumber * 47 + position * 71) % 256;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const band = Math.floor((x + y) / 40);
      const offset = y * rowLength + 1 + x * bytesPerPixel;
      pixels[offset] = (base + band * 23) % 256;
      pixels[offset + 1] = (base * 2 + band * 11) % 256;
      pixels[offset + 2] = (255 - base + band * 5) % 256;
    }
  }

  return Buffer.concat([
    pngSignature,
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(pixels)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}
