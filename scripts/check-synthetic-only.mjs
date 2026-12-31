import { buildSyntheticAccounts } from "./lib/build-synthetic-accounts.mjs";
import { findInAccounts, scanProject } from "./lib/find-non-synthetic-data.mjs";

// Run from the project folder: node scripts/check-synthetic-only.mjs
// SYNTHETIC_CHECK_FORBIDDEN_NAMES may hold names, separated by ";", that must
// not appear, such as the sample name of the profile frame. The name is given
// at run time because writing it here would break the rule.

const forbiddenNames = (process.env.SYNTHETIC_CHECK_FORBIDDEN_NAMES ?? "")
  .split(";")
  .map((name) => name.trim())
  .filter((name) => name !== "");

try {
  const accounts = buildSyntheticAccounts();
  const { filesRead, findings } = scanProject(process.cwd(), forbiddenNames);
  const all = [...findInAccounts(accounts, forbiddenNames), ...findings];

  for (const { path, line, rule } of all) {
    console.error(`${path}${line === null ? "" : `:${line}`} ${rule}`);
  }
  console.log(`Checked ${filesRead} text files and ${accounts.length} built accounts: ${all.length} findings.`);
  if (forbiddenNames.length === 0) {
    console.log("NOT CHECKED: no forbidden name was given, so the sample name of the profile frame was not searched for.");
  }
  process.exitCode = all.length === 0 ? 0 : 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : "The check could not run.");
  process.exitCode = 1;
}
