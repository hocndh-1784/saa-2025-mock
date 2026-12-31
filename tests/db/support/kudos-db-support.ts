import { randomUUID } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";
import { expect } from "vitest";

import {
  syntheticAccountId,
  syntheticAccounts,
  type SyntheticAccount,
} from "../../fixtures/synthetic-accounts";
import type { LocalSupabaseTestClients } from "./local-supabase-test-clients";

export type Row = Record<string, unknown>;

export type ErrorLike = { message: string; code?: string; statusCode?: string } | null;

export type Filter = Record<string, string | number | boolean>;

export type KudoSeed = {
  sender: string;
  receiver: string;
  status?: "published" | "hidden";
  anonymous?: boolean;
  nickname?: string | null;
};

export function accountNumbered(accountNumber: number): SyntheticAccount {
  const account = syntheticAccounts.find((candidate) => candidate.id === syntheticAccountId(accountNumber));
  if (!account) {
    throw new Error(`The fixture has no synthetic account ${accountNumber}`);
  }
  return account;
}

export async function signedInAs(clients: LocalSupabaseTestClients, account: SyntheticAccount): Promise<SupabaseClient> {
  const { client, signInError } = await clients.signInOnce(account.email);
  expect(signInError, `sign-in as ${account.email}`).toBeNull();
  return client;
}

export function expectNoError(error: ErrorLike | undefined, label: string): void {
  expect(error ? error.message : null, label).toBeNull();
}

export function expectRefused(error: ErrorLike | undefined, code: string, label: string): void {
  expect(error?.code ?? null, `${label} (expected SQLSTATE ${code}, got: ${error?.message ?? "no error"})`).toBe(
    code,
  );
}

// A view that PostgreSQL cannot write (joins, aggregates) is refused in the
// rewriter, before any grant is checked. So for a view only "some error that is
// not a missing object" is required. The missing-object codes keep the test red.
export function expectViewWriteRefused(error: ErrorLike | undefined, label: string): void {
  expect(error?.message ?? null, `${label} (expected the write to be refused, got no error)`).not.toBeNull();
  expect(["PGRST205", "42P01"], `${label} (the view is missing: ${error?.message ?? ""})`).not.toContain(error?.code);
}

export function expectStorageRefused(error: ErrorLike | undefined, statusCode: string, label: string): void {
  expect(
    error?.statusCode ?? null,
    `${label} (expected HTTP ${statusCode}, got: ${error?.message ?? "no error"})`,
  ).toBe(statusCode);
}

export async function countRows(client: SupabaseClient, table: string, filter: Filter = {}): Promise<number> {
  const { count, error } = await client.from(table).select("*", { count: "exact", head: true }).match(filter);
  expectNoError(error, `count rows of ${table}`);
  return count ?? -1;
}

export async function readRows(
  client: SupabaseClient,
  table: string,
  columns: string,
  filter: Filter = {},
): Promise<Row[]> {
  const { data, error } = await client.from(table).select(columns).match(filter);
  expectNoError(error, `read ${columns} from ${table}`);
  return checkedRows(data, `read ${columns} from ${table}`);
}

// The RED suite queries tables not yet in the generated DB types. Validate
// the dynamic response at the test boundary rather than asserting its type.
export function checkedRows(data: unknown, label: string): Row[] {
  if (data == null) return [];
  if (!Array.isArray(data) || !data.every((row): row is Row =>
    row !== null && typeof row === "object" && !Array.isArray(row))) {
    throw new Error(`${label}: expected an array of row objects`);
  }
  return data;
}

// PostgREST returns an array for a set-returning function and a single object
// for a function with OUT parameters, so both shapes are accepted here.
export function firstRow(data: unknown, label: string): Row {
  const rows: unknown[] = Array.isArray(data) ? data : data == null ? [] : [data];
  expect(rows.length, `${label} returns a row`).toBeGreaterThan(0);
  return (rows[0] ?? {}) as Row;
}

export function todayInHoChiMinh(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

export function newKudoRow(kudo: KudoSeed): Row {
  return {
    id: randomUUID(),
    sender_id: kudo.sender,
    receiver_id: kudo.receiver,
    title: null,
    body_json: { type: "doc", content: [] },
    body_text: "Synthetic kudos written by a database test",
    is_anonymous: kudo.anonymous ?? false,
    anonymous_nickname: kudo.nickname ?? null,
    status: kudo.status ?? "published",
    created_at: new Date().toISOString(),
  };
}

export async function insertKudoAsService(service: SupabaseClient, kudo: KudoSeed): Promise<string> {
  const row = newKudoRow(kudo);
  const { error } = await service.from("kudos").insert(row);
  expectNoError(error, "insert a test kudos row through the service role (table kudos)");
  return String(row.id);
}

export async function insertKudosAsService(service: SupabaseClient, kudo: KudoSeed, count: number): Promise<void> {
  const rows = Array.from({ length: count }, () => newKudoRow(kudo));
  const { error } = await service.from("kudos").insert(rows);
  expectNoError(error, `insert ${count} test kudos rows through the service role (table kudos)`);
}
