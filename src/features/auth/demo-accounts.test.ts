import { describe, expect, it } from "vitest";

import { syntheticAccounts } from "../../../tests/fixtures/synthetic-accounts";
import { demoAccountEmails, isDemoAccountEmail } from "./demo-accounts";

const seededEmails = syntheticAccounts.map((account) => account.email);

describe("demo accounts", () => {
  it("lists exactly the 40 seeded synthetic addresses, in seed order", () => {
    expect(demoAccountEmails).toEqual(seededEmails);
  });

  it("accepts every seeded address", () => {
    expect(seededEmails.filter((email) => !isDemoAccountEmail(email))).toEqual([]);
  });

  it.each([
    ["an address outside the seed", "someone@example.test"],
    ["a number beyond the seed", "sunner-40@example.test"],
    ["a second admin", "admin-02@example.test"],
    ["another letter case", "SUNNER-01@EXAMPLE.TEST"],
    ["padding around a seeded address", " sunner-01@example.test "],
    ["a seeded address with a suffix", "sunner-01@example.test.evil.test"],
    ["an empty string", ""],
    ["a missing value", undefined],
    ["a null value", null],
    ["a list holding a seeded address", ["sunner-01@example.test"]],
    ["an object", { email: "sunner-01@example.test" }],
  ])("refuses %s", (_label, value) => {
    expect(isDemoAccountEmail(value)).toBe(false);
  });
});
