import type { SupabaseClient } from "@supabase/supabase-js";

import { buildSyntheticPng } from "../../../scripts/lib/synthetic-image-files.mjs";
import { expectNoError } from "./kudos-db-support";

export const kudoImagesBucket = "kudo-images";

const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// Bytes are copied into an ArrayBuffer, which is what File and upload accept without casts.
export function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

export function asciiArrayBuffer(text: string): ArrayBuffer {
  return toArrayBuffer(Buffer.from(text, "ascii"));
}

// A complete PNG from the seed's own generator, so it decodes as a real image.
export function completePngBytes(): ArrayBuffer {
  return toArrayBuffer(buildSyntheticPng(1, 0));
}

// Only the signature and the size matter here; the padding after it is zero bytes.
export function pngOfSize(size: number): ArrayBuffer {
  const buffer = new ArrayBuffer(size);
  new Uint8Array(buffer).set(pngSignature);
  return buffer;
}

export function jpegBytes(): ArrayBuffer {
  const buffer = new ArrayBuffer(64);
  new Uint8Array(buffer).set([0xff, 0xd8, 0xff, 0xe0]);
  return buffer;
}

export function webpBytes(): ArrayBuffer {
  return toArrayBuffer(Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBPVP8 "), Buffer.alloc(40)]));
}

export function pathPattern(folder: string, extension: string): RegExp {
  const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
  return new RegExp(`^${folder}/${uuid}\\.${extension}$`);
}

export async function listFolder(service: SupabaseClient, folder: string): Promise<string[]> {
  const { data, error } = await service.storage.from(kudoImagesBucket).list(folder, { limit: 1000 });
  expectNoError(error, `list the kudo-images folder ${folder || "(root)"}`);
  return (data ?? []).map((entry) => entry.name).sort();
}

export async function removeObjects(service: SupabaseClient, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await service.storage.from(kudoImagesBucket).remove(paths);
  expectNoError(error, "remove the objects a test uploaded (bucket kudo-images)");
}
