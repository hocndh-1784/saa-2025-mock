import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  departmentCodes as fixtureDepartmentCodes,
  departmentsWithProfilesCount,
  syntheticAccounts as fixtureAccounts,
} from "../../tests/fixtures/synthetic-accounts.ts";
import { buildSyntheticAccounts, departmentCodes } from "./build-synthetic-accounts.mjs";

const publicDirectory = fileURLToPath(new URL("../../public", import.meta.url));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("buildSyntheticAccounts", () => {
  it("builds the fixture accounts: same ids, emails and roles, in the same order", () => {
    const identities = buildSyntheticAccounts().map(({ id, email, role }) => ({ email, id, role }));

    expect(identities).toEqual(fixtureAccounts);
  });

  it("gives the same people on every call without using Math.random", () => {
    const mathRandom = vi.spyOn(Math, "random");

    expect(buildSyntheticAccounts()).toEqual(buildSyntheticAccounts());
    expect(mathRandom).not.toHaveBeenCalled();
  });

  it("names 39 sunners and one admin with a label, a given name and a number", () => {
    const names = buildSyntheticAccounts().map((account) => account.fullName);

    expect(names.filter((name) => /^Sunner \S+ \d{2}$/.test(name))).toHaveLength(39);
    expect(names.filter((name) => /^Admin \S+ 01$/.test(name))).toHaveLength(1);
    expect(new Set(names).size).toBe(names.length);
  });

  it("uses only example.test addresses", () => {
    const emails = buildSyntheticAccounts().map((account) => account.email);

    expect(emails.filter((email) => !email.endsWith("@example.test"))).toEqual([]);
  });

  it("spreads the accounts over the first 8 synthetic departments", () => {
    const usedCodes = [...new Set(buildSyntheticAccounts().map((account) => account.departmentCode))];

    expect(departmentCodes).toEqual(fixtureDepartmentCodes);
    expect(usedCodes).toEqual(fixtureDepartmentCodes.slice(0, departmentsWithProfilesCount));
  });

  it("points every avatar at a generated placeholder file and gives every account a title", () => {
    const accounts = buildSyntheticAccounts();

    expect(accounts.filter((account) => !existsSync(`${publicDirectory}${account.avatarPath}`))).toEqual([]);
    expect(accounts.filter((account) => account.title.trim() === "")).toEqual([]);
  });
});
