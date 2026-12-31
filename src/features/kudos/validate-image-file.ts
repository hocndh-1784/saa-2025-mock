export const kudoImageMaxBytes = 5242880;

export const kudoImageMimeTypes = ["image/png", "image/jpeg", "image/webp"] as const;

export type KudoImageMimeType = (typeof kudoImageMimeTypes)[number];

export type ImageValidationCode = "image_type_not_allowed" | "image_too_large" | "image_empty";

export type ImageValidationResult = { ok: true; type: KudoImageMimeType } | { ok: false; code: ImageValidationCode };

const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const jpegSignature = [0xff, 0xd8, 0xff];
const riffTag = [0x52, 0x49, 0x46, 0x46];
const webpTag = [0x57, 0x45, 0x42, 0x50];
const webpTagOffset = 8;
const leadingByteCount = webpTagOffset + webpTag.length;

function hasBytesAt(bytes: Uint8Array, offset: number, expected: readonly number[]): boolean {
  return bytes.length >= offset + expected.length && expected.every((value, index) => bytes[offset + index] === value);
}

export function detectImageType(bytes: Uint8Array): KudoImageMimeType | null {
  if (hasBytesAt(bytes, 0, pngSignature)) {
    return "image/png";
  }
  if (hasBytesAt(bytes, 0, jpegSignature)) {
    return "image/jpeg";
  }
  if (hasBytesAt(bytes, 0, riffTag) && hasBytesAt(bytes, webpTagOffset, webpTag)) {
    return "image/webp";
  }
  return null;
}

export async function validateImageFile(file: Blob): Promise<ImageValidationResult> {
  if (file.size === 0) {
    return { ok: false, code: "image_empty" };
  }
  if (file.size > kudoImageMaxBytes) {
    return { ok: false, code: "image_too_large" };
  }

  const leadingBytes = new Uint8Array(await file.slice(0, leadingByteCount).arrayBuffer());
  const detectedType = detectImageType(leadingBytes);
  if (detectedType === null || file.type !== detectedType) {
    return { ok: false, code: "image_type_not_allowed" };
  }
  return { ok: true, type: detectedType };
}
