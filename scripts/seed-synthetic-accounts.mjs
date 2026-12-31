import { setTimeout as delay } from "node:timers/promises";

import { createClient } from "@supabase/supabase-js";

import { buildSyntheticAccounts, departmentCodes } from "./lib/build-synthetic-accounts.mjs";
import { readLocalSeedEnv, withoutSecrets } from "./lib/read-local-seed-env.mjs";

const requiredSecretNames = ["SUPABASE_SERVICE_ROLE_KEY", "DEMO_ACCOUNT_PASSWORD"];
const schemaReadyAttempts = 20;
const schemaReadyDelayMs = 500;
const usersPerPage = 200;

async function waitForIdentitySchema(supabase) {
  for (let attempt = 1; attempt <= schemaReadyAttempts; attempt += 1) {
    const { count, error } = await supabase
      .from("departments")
      .select("code", { count: "exact", head: true });
    if (!error && count === departmentCodes.length) {
      return;
    }
    await delay(schemaReadyDelayMs);
  }
  throw new Error(
    `The identity schema is not ready: expected ${departmentCodes.length} departments. Run the local reset first.`,
  );
}

async function listExistingUsers(supabase) {
  const users = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: usersPerPage });
    if (error) {
      throw new Error(`Could not list auth users: ${error.message}`);
    }
    users.push(...data.users);
    if (data.users.length < usersPerPage) {
      return users;
    }
  }
}

async function saveAuthUser(supabase, account, password, existingUsers) {
  const sameEmail = existingUsers.find((user) => user.email === account.email);
  if (sameEmail && sameEmail.id !== account.id) {
    throw new Error(`${account.email} already exists under another id. Run the local reset first.`);
  }

  const attributes = { email: account.email, password, email_confirm: true };
  const alreadySeeded = existingUsers.some((user) => user.id === account.id);
  const { error } = alreadySeeded
    ? await supabase.auth.admin.updateUserById(account.id, attributes)
    : await supabase.auth.admin.createUser({ id: account.id, ...attributes });
  if (error) {
    throw new Error(`Could not save auth user ${account.email}: ${error.message}`);
  }
}

async function saveProfiles(supabase, accounts) {
  const rows = accounts.map((account) => ({
    id: account.id,
    full_name: account.fullName,
    avatar_path: account.avatarPath,
    department_code: account.departmentCode,
    title: account.title,
    role: account.role,
    is_synthetic: true,
  }));
  const { error } = await supabase.from("profiles").upsert(rows, { onConflict: "id" });
  if (error) {
    throw new Error(`Could not save profiles: ${error.message}`);
  }
}

async function main() {
  const { url, secrets } = readLocalSeedEnv(requiredSecretNames);
  const password = secrets.DEMO_ACCOUNT_PASSWORD;
  const supabase = createClient(url, secrets.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const accounts = buildSyntheticAccounts();

  await waitForIdentitySchema(supabase);
  const existingUsers = await listExistingUsers(supabase);
  for (const account of accounts) {
    await saveAuthUser(supabase, account, password, existingUsers);
  }
  await saveProfiles(supabase, accounts);

  const adminCount = accounts.filter((account) => account.role === "admin").length;
  console.log(
    `Seeded ${accounts.length} synthetic accounts (${accounts.length - adminCount} users, ${adminCount} admin).`,
  );
}

main().catch((error) => {
  console.error(withoutSecrets(error instanceof Error ? error.message : "Seeding failed."));
  process.exitCode = 1;
});
