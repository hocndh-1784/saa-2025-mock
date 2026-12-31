import { randomUUID } from "node:crypto";

import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { userA, userB } from "../fixtures/synthetic-accounts";
import { connectToLocalSupabase, type LocalSupabaseTestClients } from "./support/local-supabase-test-clients";
import { expectNoError, expectStorageRefused, signedInAs, type ErrorLike } from "./support/kudos-db-support";

const bucket = "kudo-images";
const fiveMiB = 5 * 1024 * 1024;
const png = { contentType: "image/png" };
const createdPaths: string[] = [];

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

// Before the bucket exists, removing its objects answers "not found". That is
// not a cleanup failure, so the RED run keeps its own assertion failures.
function isMissingBucket(error: ErrorLike): boolean {
  return error?.statusCode === "404" || /not found/i.test(error?.message ?? "");
}

afterEach(async () => {
  const paths = createdPaths.splice(0);
  if (paths.length === 0) {
    return;
  }
  const { error } = await supabase.serviceRole.storage.from(bucket).remove(paths);
  if (error && !isMissingBucket(error)) {
    expectNoError(error, "remove the test images from the kudo-images bucket");
  }
});

function ownPath(): string {
  const path = `${userA.id}/${randomUUID()}.png`;
  createdPaths.push(path);
  return path;
}

describe("kudo-images bucket rules (F9.5, A-16)", () => {
  it("is private, accepts only PNG, JPEG and WebP, and limits a file to 5 MB", async () => {
    const { data, error } = await supabase.serviceRole.storage.listBuckets();

    expectNoError(error, "list storage buckets");
    const found = data?.find((candidate) => candidate.id === bucket);
    expect(found, "the kudo-images bucket exists").toBeDefined();
    expect(found?.public, "the bucket is private").toBe(false);
    expect([5_000_000, fiveMiB], "the size limit is 5 MB, decimal or binary (open question)").toContain(
      found?.file_size_limit,
    );
    expect([...(found?.allowed_mime_types ?? [])].sort(), "allowed types").toEqual([
      "image/jpeg",
      "image/png",
      "image/webp",
    ]);
  });

  it("lets a signed-in user upload into their own folder and read the file back, and keeps the anonymous client out", async () => {
    const client = await signedInAs(supabase, userA);
    const path = ownPath();

    const upload = await client.storage.from(bucket).upload(path, Buffer.from("synthetic image"), png);
    expectNoError(upload.error, "upload into the uploader's own folder");
    const download = await client.storage.from(bucket).download(path);
    expectNoError(download.error, "signed-in read of the uploaded file");
    expect(download.data, "the uploaded file reads back").not.toBeNull();

    const anonymous = await supabase.anon.storage.from(bucket).download(path);
    expect(anonymous.error, "the anonymous client cannot read the file").not.toBeNull();
    expect(anonymous.data).toBeNull();
  });

  it("refuses an upload into another user's folder with HTTP 403, after the same user's own upload succeeds", async () => {
    const client = await signedInAs(supabase, userA);
    const control = await client.storage.from(bucket).upload(ownPath(), Buffer.from("synthetic image"), png);
    expectNoError(control.error, "positive control: an upload into the own folder is accepted");
    const path = `${userB.id}/${randomUUID()}.png`;
    createdPaths.push(path);

    const { error } = await client.storage.from(bucket).upload(path, Buffer.from("synthetic image"), png);

    expectStorageRefused(error, "403", "upload into another user's folder");
  });

  it("refuses an upload from the anonymous client with HTTP 403, after a signed-in upload succeeds", async () => {
    const client = await signedInAs(supabase, userA);
    const control = await client.storage.from(bucket).upload(ownPath(), Buffer.from("synthetic image"), png);
    expectNoError(control.error, "positive control: an upload into the own folder is accepted");

    const { error } = await supabase.anon.storage.from(bucket).upload(ownPath(), Buffer.from("synthetic image"), png);

    expectStorageRefused(error, "403", "upload by the anonymous client");
  });

  it("refuses a file type outside PNG, JPEG and WebP with HTTP 415", async () => {
    const client = await signedInAs(supabase, userA);

    const { error } = await client.storage
      .from(bucket)
      .upload(ownPath(), Buffer.from("synthetic text"), { contentType: "text/plain" });

    expectStorageRefused(error, "415", "upload of a text file");
  });

  it("refuses a file of 5,242,881 bytes with HTTP 413, which is over either reading of 5 MB", async () => {
    const client = await signedInAs(supabase, userA);

    const { error } = await client.storage.from(bucket).upload(ownPath(), Buffer.alloc(fiveMiB + 1), png);

    expectStorageRefused(error, "413", "upload of 5,242,881 bytes");
  });

  it("accepts a file of 4,000,000 bytes, which is under either reading of 5 MB", async () => {
    const client = await signedInAs(supabase, userA);

    const { error } = await client.storage.from(bucket).upload(ownPath(), Buffer.alloc(4_000_000), png);

    expectNoError(error, "upload of 4,000,000 bytes");
  });

  it("lets a signed-in user read a file another user uploaded", async () => {
    const path = `${userB.id}/${randomUUID()}.png`;
    createdPaths.push(path);
    const uploaded = await supabase.serviceRole.storage.from(bucket).upload(path, Buffer.from("synthetic image"), png);
    expectNoError(uploaded.error, "service role upload into another user's folder");
    const client = await signedInAs(supabase, userA);

    const download = await client.storage.from(bucket).download(path);

    expectNoError(download.error, "signed-in read of another user's image");
    expect(download.data, "the image reads back").not.toBeNull();
  });

  it("keeps another user's image unchanged: a signed-in user can neither overwrite nor delete it", async () => {
    const path = `${userB.id}/${randomUUID()}.png`;
    createdPaths.push(path);
    const seeded = await supabase.serviceRole.storage.from(bucket).upload(path, Buffer.from("synthetic image"), png);
    expectNoError(seeded.error, "service role upload into another user's folder");
    const client = await signedInAs(supabase, userA);

    const overwrite = await client.storage
      .from(bucket)
      .upload(path, Buffer.from("replaced image"), { ...png, upsert: true });
    expectStorageRefused(overwrite.error, "403", "overwrite of another user's image");
    const removed = await client.storage.from(bucket).remove([path]);
    expect(removed.data ?? [], "remove of another user's image deletes nothing").toEqual([]);

    const after = await supabase.serviceRole.storage.from(bucket).download(path);
    expectNoError(after.error, "service role read after the refused writes");
    expect(await after.data?.text(), "the image keeps its original bytes").toBe("synthetic image");
  });
});
