import { buildSyntheticAccounts } from "../../../scripts/lib/build-synthetic-accounts.mjs";

export const demoAccountEmails: readonly string[] = buildSyntheticAccounts().map((account) => account.email);

const demoAccountEmailSet = new Set(demoAccountEmails);

export function isDemoAccountEmail(value: unknown): boolean {
  return typeof value === "string" && demoAccountEmailSet.has(value);
}
