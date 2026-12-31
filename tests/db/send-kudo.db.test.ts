import { randomUUID } from "node:crypto";

import { beforeAll, describe, expect, it } from "vitest";

import { syntheticAccountId } from "../fixtures/synthetic-accounts";
import { isolateKudosState } from "./support/kudos-db-snapshot";
import { connectToLocalSupabase, type LocalSupabaseTestClients } from "./support/local-supabase-test-clients";
import {
  accountNumbered,
  countRows,
  expectNoError,
  insertKudosAsService,
  readRows,
  signedInAs,
} from "./support/kudos-db-support";

type SendArgs = {
  receiver: string | null;
  title: string | null;
  body_json: unknown;
  body_text: string;
  hashtag_ids: number[];
  image_paths: string[];
  is_anonymous: boolean;
  nickname: string | null;
};

const writer = accountNumbered(30);
const otherUser = accountNumbered(31);
const plainReceiver = syntheticAccountId(38);
const receiverWithNineKudos = syntheticAccountId(37);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

isolateKudosState(() => supabase.serviceRole);

function validArgs(overrides: Partial<SendArgs> = {}): SendArgs {
  return {
    receiver: plainReceiver,
    title: "Synthetic title",
    body_json: { type: "doc", content: [] },
    body_text: "Synthetic thanks",
    hashtag_ids: [1, 2],
    image_paths: [],
    is_anonymous: false,
    nickname: null,
    ...overrides,
  };
}

async function writeCounts(): Promise<Record<string, number>> {
  const service = supabase.serviceRole;
  return {
    kudos: await countRows(service, "kudos"),
    kudo_hashtags: await countRows(service, "kudo_hashtags"),
    kudo_images: await countRows(service, "kudo_images"),
    star_level_events: await countRows(service, "star_level_events"),
  };
}

describe("send_kudo stores a valid kudos (AC-K-03)", () => {
  it("stores the kudos with its hashtags and images in the order given", async () => {
    const client = await signedInAs(supabase, writer);
    const images = [`${writer.id}/first.png`, `${writer.id}/second.webp`];

    const { data, error } = await client.rpc("send_kudo", validArgs({ hashtag_ids: [2, 1], image_paths: images }));

    expectNoError(error, "send_kudo with valid input");
    const id = String(data);
    expect(id, "send_kudo returns the new kudos id").toMatch(uuidPattern);
    const [kudo] = await readRows(supabase.serviceRole, "kudos", "sender_id, receiver_id, status, is_anonymous", { id });
    expect(kudo, "the kudos row exists").toMatchObject({
      sender_id: writer.id,
      receiver_id: plainReceiver,
      status: "published",
      is_anonymous: false,
    });
    const tags = await readRows(supabase.serviceRole, "kudo_hashtags", "hashtag_id", { kudo_id: id });
    expect(tags.map((row) => row.hashtag_id).sort()).toEqual([1, 2]);
    const pictures = await readRows(supabase.serviceRole, "kudo_images", "position, storage_path", { kudo_id: id });
    expect(pictures.sort((a, b) => Number(a.position) - Number(b.position))).toEqual([
      { position: 0, storage_path: images[0] },
      { position: 1, storage_path: images[1] },
    ]);
  });

  it("keeps the real sender on an anonymous kudos and stores its nickname, title and text", async () => {
    const client = await signedInAs(supabase, writer);

    const { data, error } = await client.rpc(
      "send_kudo",
      validArgs({ is_anonymous: true, nickname: "Synthetic nick", title: "Anonymous title", body_text: "Anonymous text" }),
    );

    expectNoError(error, "anonymous send_kudo");
    const columns = "sender_id, is_anonymous, anonymous_nickname, title, body_text";
    const [kudo] = await readRows(supabase.serviceRole, "kudos", columns, { id: String(data) });
    expect(kudo).toEqual({
      sender_id: writer.id,
      is_anonymous: true,
      anonymous_nickname: "Synthetic nick",
      title: "Anonymous title",
      body_text: "Anonymous text",
    });
  });

  it("accepts body, title, hashtag and image limits for a named kudos", async () => {
    const client = await signedInAs(supabase, writer);
    const images = Array.from({ length: 5 }, (_, index) => `${writer.id}/limit-${index}.png`);

    const { data, error } = await client.rpc(
      "send_kudo",
      validArgs({
        title: "t".repeat(100),
        body_text: "b".repeat(5000),
        hashtag_ids: [1, 2, 3, 4, 5],
        image_paths: images,
        is_anonymous: false,
        nickname: null,
      }),
    );

    expectNoError(error, "send_kudo at every limit");
    const id = String(data);
    const tags = await readRows(supabase.serviceRole, "kudo_hashtags", "hashtag_id", { kudo_id: id });
    expect(tags, "five hashtags are stored").toHaveLength(5);
    const pictures = await readRows(supabase.serviceRole, "kudo_images", "position", { kudo_id: id });
    expect(pictures.map((row) => Number(row.position)).sort()).toEqual([0, 1, 2, 3, 4]);
  });
  it("accepts the 50-character nickname limit without anonymous attachments", async () => {
    const client = await signedInAs(supabase, writer);
    const { data, error } = await client.rpc(
      "send_kudo", validArgs({ is_anonymous: true, nickname: "n".repeat(50) }),
    );
    expectNoError(error, "anonymous nickname at limit");
    const [row] = await readRows(supabase.serviceRole, "kudos", "anonymous_nickname", { id: String(data) });
    expect(row?.anonymous_nickname).toBe("n".repeat(50));
  });

  it("fails closed on anonymous attachments rather than exposing uploader-prefixed paths (D-112 local default)", async () => {
    const client = await signedInAs(supabase, writer);
    const { error } = await client.rpc("send_kudo", validArgs({
      is_anonymous: true, image_paths: [`${writer.id}/anonymous.png`],
    }));
    expect(error?.message ?? null).toBe("anonymous_images_not_supported");
  });
});

describe("send_kudo creates the star-level row at 10, 20 and 50 received kudos (AC-K-04)", () => {
  it("adds one level-1 row when the tenth kudos arrives and no second one for a later kudos", async () => {
    const client = await signedInAs(supabase, writer);
    const service = supabase.serviceRole;
    const levels = async () =>
      (await readRows(service, "star_level_events", "star_level", { profile_id: receiverWithNineKudos })).map(
        (row) => Number(row.star_level),
      );
    expect(
      await countRows(service, "kudos", { receiver_id: receiverWithNineKudos, status: "published" }),
      "the receiver starts with 9 published kudos",
    ).toBe(9);

    const tenth = await client.rpc("send_kudo", validArgs({ receiver: receiverWithNineKudos }));
    expectNoError(tenth.error, "the tenth kudos");
    expect(await levels(), "one level-1 row at 10").toEqual([1]);

    const eleventh = await client.rpc("send_kudo", validArgs({ receiver: receiverWithNineKudos }));
    expectNoError(eleventh.error, "the eleventh kudos");
    expect(await levels(), "still one level-1 row after 11").toEqual([1]);
  });

  it.each([
    [2, 20],
    [3, 50],
  ])("adds one level-%i row when kudos number %i arrives", async (level, number) => {
    const client = await signedInAs(supabase, writer);
    await insertKudosAsService(supabase.serviceRole, { sender: otherUser.id, receiver: plainReceiver }, number - 1);

    const sent = await client.rpc("send_kudo", validArgs());

    expectNoError(sent.error, `kudos number ${number}`);
    const rows = await readRows(supabase.serviceRole, "star_level_events", "star_level", { profile_id: plainReceiver });
    expect(rows.filter((row) => Number(row.star_level) === level), `one level-${level} row`).toHaveLength(1);
  });
});

describe("send_kudo refuses each KC-11 case and writes nothing (AC-K-03)", () => {
  const rejections: Array<[string, Partial<SendArgs>]> = [
    ["recipient_required", { receiver: null }],
    ["unknown_recipient", { receiver: randomUUID() }],
    ["cannot_send_to_self", { receiver: writer.id }],
    ["body_required", { body_text: "" }],
    ["body_too_long", { body_text: "b".repeat(5001) }],
    ["title_too_long", { title: "t".repeat(101) }],
    ["nickname_too_long", { is_anonymous: true, nickname: "n".repeat(51) }],
    ["hashtag_required", { hashtag_ids: [] }],
    ["too_many_hashtags", { hashtag_ids: [1, 2, 3, 4, 5, 6] }],
    ["unknown_hashtag", { hashtag_ids: [14] }],
    ["too_many_images", { image_paths: Array.from({ length: 6 }, (_, index) => `${writer.id}/extra-${index}.png`) }],
    ["image_path_not_owned", { image_paths: [`${otherUser.id}/not-mine.png`] }],
  ];

  it.each(rejections)("refuses %s and leaves kudos, tags, images and star rows unchanged", async (name, overrides) => {
    const client = await signedInAs(supabase, writer);
    const before = await writeCounts();

    const { error } = await client.rpc("send_kudo", validArgs(overrides));

    expect(error?.message ?? null, `send_kudo must refuse with the named error ${name}`).toBe(name);
    expect(await writeCounts(), `no row written after ${name}`).toEqual(before);
  });
});
