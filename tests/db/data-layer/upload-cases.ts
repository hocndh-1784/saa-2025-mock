import { afterEach, describe, expect, it } from "vitest";

import { uploadKudoImage } from "../../../src/features/kudos/upload-kudo-image";
import {
  asciiArrayBuffer,
  completePngBytes,
  jpegBytes,
  kudoImagesBucket,
  listFolder,
  pathPattern,
  pngOfSize,
  removeObjects,
  webpBytes,
} from "../support/data-layer-storage";
import { viewerOne, writer } from "../support/data-layer-viewers";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";
import { expectNoError, signedInAs } from "../support/kudos-db-support";

const maxBytes = 5_242_880;
const hostileNames = ["../../x.svg", `${viewerOne.id}/stolen.png`];
const disguised: Array<[string, ArrayBuffer]> = [
  ["an SVG", asciiArrayBuffer('<svg xmlns="http://www.w3.org/2000/svg"></svg>')],
  ["a GIF", asciiArrayBuffer("GIF89a")],
  ["an HTML page", asciiArrayBuffer("<!doctype html><html><script>alert(1)</script></html>")],
];
const accepted: Array<[string, ArrayBuffer, string, string]> = [
  ["JPEG bytes declared as image/jpeg", jpegBytes(), "image/jpeg", "(jpg|jpeg)"],
  ["WebP bytes declared as image/webp", webpBytes(), "image/webp", "webp"],
];

export function registerUploadCases(getClients: () => LocalSupabaseTestClients): void {
  describe("uploading a kudos image (AC-S-06, KC-7, F9.5, A-16)", () => {
    // Every object a test stores is removed after it, through the service role.
    const uploaded: string[] = [];
    afterEach(async () => {
      await removeObjects(getClients().serviceRole, uploaded.splice(0));
    });

    async function upload(client: Parameters<typeof uploadKudoImage>[0], bytes: ArrayBuffer, name: string, type: string) {
      const result = await uploadKudoImage(client, new File([bytes], name, { type }));
      if (result.ok) uploaded.push(result.data.path);
      return result;
    }

    it("stores real PNG bytes under the caller's folder and reads them back", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, writer);
      const bytes = completePngBytes();

      const result = await upload(client, bytes, "picture.png", "image/png");

      expect(result.ok, "the upload is served").toBe(true);
      if (!result.ok) return;
      expect(result.data.path).toMatch(pathPattern(writer.id, "png"));
      const { data, error } = await client.storage.from(kudoImagesBucket).download(result.data.path);
      expectNoError(error, "read the uploaded file back");
      const readBack = data ? Buffer.from(await data.arrayBuffer()) : Buffer.alloc(0);
      expect(readBack.equals(Buffer.from(bytes)), "the bytes read back are the bytes sent").toBe(true);
    });

    it.each(hostileNames)("ignores the client file name %s and stores under the caller's folder", async (name) => {
      const client = await signedInAs(getClients(), writer);

      expect(await upload(client, completePngBytes(), name, "image/png")).toEqual({
        ok: true,
        data: { path: expect.stringMatching(pathPattern(writer.id, "png")) },
      });
    });

    it.each(disguised)("refuses %s declared as image/png and stores nothing", async (_label, bytes) => {
      const clients = getClients();
      const client = await signedInAs(clients, writer);
      const before = await listFolder(clients.serviceRole, writer.id);

      expect(await upload(client, bytes, "x.png", "image/png")).toEqual({ ok: false, error: "image_type_not_allowed" });
      expect(await listFolder(clients.serviceRole, writer.id), "the caller's folder is unchanged").toEqual(before);
    });

    it("refuses a PNG declared as image/jpeg and stores nothing", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, writer);
      const before = await listFolder(clients.serviceRole, writer.id);

      expect(await upload(client, pngOfSize(64), "x.jpg", "image/jpeg")).toEqual({
        ok: false,
        error: "image_type_not_allowed",
      });
      expect(await listFolder(clients.serviceRole, writer.id), "the caller's folder is unchanged").toEqual(before);
    });

    it.each(accepted)("accepts %s", async (_label, bytes, type, extension) => {
      const client = await signedInAs(getClients(), writer);

      expect(await upload(client, bytes, "picture", type)).toEqual({
        ok: true,
        data: { path: expect.stringMatching(pathPattern(writer.id, extension)) },
      });
    });

    it("refuses an empty file with image_empty", async () => {
      const client = await signedInAs(getClients(), writer);

      expect(await upload(client, new ArrayBuffer(0), "empty.png", "image/png")).toEqual({
        ok: false,
        error: "image_empty",
      });
    });

    it("refuses a file of 5,242,881 bytes with image_too_large", async () => {
      const client = await signedInAs(getClients(), writer);

      expect(await upload(client, pngOfSize(maxBytes + 1), "big.png", "image/png")).toEqual({
        ok: false,
        error: "image_too_large",
      });
    });

    it("accepts a file of exactly 5,242,880 bytes", async () => {
      const client = await signedInAs(getClients(), writer);

      expect(await upload(client, pngOfSize(maxBytes), "limit.png", "image/png")).toEqual({
        ok: true,
        data: { path: expect.stringMatching(pathPattern(writer.id, "png")) },
      });
    });

    it("answers an anonymous reader with not_signed_in and stores nothing", async () => {
      const clients = getClients();
      const before = await listFolder(clients.serviceRole, "");

      expect(await upload(clients.anon, completePngBytes(), "picture.png", "image/png")).toEqual({
        ok: false,
        error: "not_signed_in",
      });
      expect(await listFolder(clients.serviceRole, ""), "the bucket's folders are unchanged").toEqual(before);
    });
  });
}
