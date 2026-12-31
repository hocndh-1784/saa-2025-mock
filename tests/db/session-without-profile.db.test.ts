import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { assertLocalSupabaseUrl } from "../../scripts/lib/assert-local-supabase.mjs";
import { completeSignIn } from "../../src/features/auth/complete-sign-in";
import { loadCurrentProfile } from "../../src/features/auth/load-current-profile";
import { userA } from "../fixtures/synthetic-accounts";
import { connectToLocalSupabase, type LocalSupabaseTestClients } from "./support/local-supabase-test-clients";

// A real auth user that has no profiles row, as a self-registered or Google
// account would be. It exists only while this file runs, and its id lies
// outside the range the seed uses.
const outsider = {
  id: "00000000-0000-4000-8000-00000000f001",
  email: "no-profile@example.test",
};

let supabase: LocalSupabaseTestClients;

const sharedPassword = () => process.env.DEMO_ACCOUNT_PASSWORD?.trim() ?? "";

async function removeOutsider(): Promise<void> {
  await supabase.serviceRole.auth.admin.deleteUser(outsider.id);
}

/**
 * Signs in on a new client. Each call opens its own session, so a test that
 * ends its session cannot disturb another test or another file.
 */
async function signInWithOwnSession(email: string): Promise<SupabaseClient> {
  const client = createClient(
    assertLocalSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
  const { error } = await client.auth.signInWithPassword({ email, password: sharedPassword() });
  expect(error?.message ?? null, `sign-in as ${email}`).toBeNull();
  return client;
}

beforeAll(async () => {
  supabase = connectToLocalSupabase();
  await removeOutsider();
  const created = await supabase.serviceRole.auth.admin.createUser({
    id: outsider.id,
    email: outsider.email,
    password: sharedPassword(),
    email_confirm: true,
  });
  expect(created.error?.message ?? null, "creating the account without a profile").toBeNull();
});

afterAll(async () => {
  await removeOutsider();
});

describe("a session without a profile row", () => {
  it("is a real session and still counts as signed out", async () => {
    const client = await signInWithOwnSession(outsider.email);

    expect((await client.auth.getUser()).data.user?.id).toBe(outsider.id);
    expect(await loadCurrentProfile(client)).toBeNull();
  });

  it("cannot gain a profile row by writing one", async () => {
    const client = await signInWithOwnSession(outsider.email);

    const { error } = await client.from("profiles").insert({
      id: outsider.id,
      full_name: "Outsider",
      avatar_path: "/placeholders/avatar-01.svg",
      department_code: "DEPT-01",
      title: "None",
      role: "admin",
      is_synthetic: true,
    });

    expect(error).not.toBeNull();
    expect(await loadCurrentProfile(client)).toBeNull();
  });

  it("is sent back to the login error and ended when sign-in completes", async () => {
    const client = await signInWithOwnSession(outsider.email);

    expect(await completeSignIn(client)).toBe("/login?error=auth");
    expect((await client.auth.getSession()).data.session).toBeNull();
  });
});

describe("completeSignIn for a seeded account", () => {
  it("leads to the homepage and keeps the session", async () => {
    const client = await signInWithOwnSession(userA.email);

    expect(await completeSignIn(client)).toBe("/");
    expect((await client.auth.getSession()).data.session).not.toBeNull();
  });
});
