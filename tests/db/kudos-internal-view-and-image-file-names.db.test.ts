import { beforeAll, describe, expect, it } from "vitest";

import { syntheticAccountId } from "../fixtures/synthetic-accounts";
import { seededKudos } from "../fixtures/synthetic-kudos-named-cases";
import { isolateKudosState } from "./support/kudos-db-snapshot";
import { connectToLocalSupabase, type LocalSupabaseTestClients } from "./support/local-supabase-test-clients";
import {
  accountNumbered,
  countRows,
  expectRefused,
  insertKudoAsService,
  readRows,
  signedInAs,
} from "./support/kudos-db-support";

const writer = accountNumbered(30);
const receiver = syntheticAccountId(38);
const folderNames = [".", ".."];

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

isolateKudosState(() => supabase.serviceRole);

describe("the view that names the real sender of every kudos stays closed to clients (AC-K-01, AC-K-06)", () => {
  it("refuses the anonymous client and a signed-in user, and serves the service role", async () => {
    const client = await signedInAs(supabase, writer);

    const anonymous = await supabase.anon.from("kudo_heart_credit_owners").select("*").limit(1);
    expectRefused(anonymous.error, "42501", "read of kudo_heart_credit_owners by the anonymous client");

    const signedIn = await client.from("kudo_heart_credit_owners").select("*").limit(1);
    expectRefused(signedIn.error, "42501", "read of kudo_heart_credit_owners by a signed-in user");
    expect(signedIn.data).toBeNull();

    const owners = await readRows(supabase.serviceRole, "kudo_heart_credit_owners", "owner_id", {
      kudo_id: seededKudos.anonWithNickname.id,
    });
    expect(owners).toEqual([{ owner_id: seededKudos.anonWithNickname.sender }]);
  });
});

describe("an image file cannot be named like a folder (AC-K-03, AC-K-07)", () => {
  it.each(folderNames)("send_kudo refuses the file name %j and writes nothing", async (fileName) => {
    const client = await signedInAs(supabase, writer);
    const kudosBefore = await countRows(supabase.serviceRole, "kudos");
    const imagesBefore = await countRows(supabase.serviceRole, "kudo_images");

    const { error } = await client.rpc("send_kudo", {
      receiver,
      title: null,
      body_json: { type: "doc", content: [] },
      body_text: "Synthetic thanks",
      hashtag_ids: [1],
      image_paths: [`${writer.id}/${fileName}`],
      is_anonymous: false,
      nickname: null,
    });

    expect(error?.message ?? null, `send_kudo with the image file name ${fileName}`).toBe("image_path_not_owned");
    expect(await countRows(supabase.serviceRole, "kudos")).toBe(kudosBefore);
    expect(await countRows(supabase.serviceRole, "kudo_images")).toBe(imagesBefore);
  });

  it.each(folderNames)("the table refuses the file name %j to the service role as well", async (fileName) => {
    const kudoId = await insertKudoAsService(supabase.serviceRole, { sender: writer.id, receiver });

    const { error } = await supabase.serviceRole
      .from("kudo_images")
      .insert({ kudo_id: kudoId, position: 0, storage_path: `${writer.id}/${fileName}` });

    expectRefused(error, "23514", `image row with the file name ${fileName} through the service role`);
    expect(error?.message).toBe("image_path_not_owned");
    expect(await countRows(supabase.serviceRole, "kudo_images", { kudo_id: kudoId })).toBe(0);
  });
});
