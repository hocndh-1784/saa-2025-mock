import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { syntheticGivenNames } from "./synthetic-names.mjs";

// XC-1: seed data, fixtures and docs name no real person. A finding holds the
// place and the rule and never the text that was found, so a report can be
// pasted anywhere.

/** Only these folders are read. Environment files, git data, lock files and plans are outside them. */
export const textRoots = ["src", "tests", "scripts", "messages", "docs", "supabase/migrations"];
/** Searched for photo files by name only. */
const photoRoots = ["public", ...textRoots];

const textFile = /\.(?:[cm]?[jt]sx?|jsonc?|md|sql|css|ya?ml|toml|csv|txt|html|svg)$/i;
const photoFile = /\.(?:jpe?g|heic|heif|png|webp|avif|gif|bmp|tiff?)$/i;
// Pictures of the running app. Someone has to look at them: a file name does not show what they hold.
const screenshotFolder = "docs/local-demo-evidence/";
const testFile = /\.test\.(?:mjs|tsx?)$/;
// What the seed writes, what the fixtures state and what a reader sees. A test elsewhere may use a hostile
// address, as long as its domain ends in the reserved ".test".
const seedOrFixture = /^(?:tests\/fixtures|scripts|messages|docs|supabase)\//;

// The last label has a letter, so neither an IP address nor a package version counts as an email.
const emailDomain = /(?<=[\w.%+}-])@((?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*)/gi;
const labelledName = /\b(?:Sunner|Admin) (\p{Lu}\p{L}*) \d{2}\b/gu;
const accountName = /^(?:Sunner|Admin) (\p{Lu}\p{L}*) \d{2}$/u;
const placeholderAvatar = /^\/placeholders\/avatar-\d{2}\.svg$/;

const folded = (text) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").replace(/\s+/g, " ").trim().toLowerCase();
const isListedName = (givenName) => syntheticGivenNames.includes(givenName.normalize("NFC"));

/**
 * @typedef {{ path: string, line: number | null, rule: string }} Finding
 * @param {{ path: string, text: string }} file
 * @param {readonly string[]} [forbiddenNames]
 * @returns {Finding[]}
 */
export function findInText({ path: filePath, text }, forbiddenNames = []) {
  const mustBeExampleTest = seedOrFixture.test(filePath) && !testFile.test(filePath);
  const forbidden = forbiddenNames.map(folded).filter((name) => name !== "");

  return text.split("\n").flatMap((content, index) => {
    const line = content.normalize("NFC");
    const rules = [];
    for (const [, domain] of line.matchAll(emailDomain)) {
      const host = domain.toLowerCase();
      if (mustBeExampleTest ? host !== "example.test" : !host.endsWith(".test")) {
        rules.push("email-not-synthetic");
      }
    }
    for (const [, givenName] of line.matchAll(labelledName)) {
      if (!isListedName(givenName)) {
        rules.push("name-not-in-list");
      }
    }
    const comparable = folded(line);
    if (forbidden.some((name) => comparable.includes(name))) {
      rules.push("forbidden-name");
    }
    return [...new Set(rules)].map((rule) => ({ path: filePath, line: index + 1, rule }));
  });
}

/**
 * The accounts as the seed builds them, because most names never stand in a file.
 *
 * @param {ReadonlyArray<{ email: string, fullName: string, avatarPath: string }>} accounts
 * @param {readonly string[]} [forbiddenNames]
 * @returns {Finding[]}
 */
export function findInAccounts(accounts, forbiddenNames = []) {
  const forbidden = forbiddenNames.map(folded).filter((name) => name !== "");

  return accounts.flatMap(({ email, fullName, avatarPath }, index) => {
    const rules = [];
    if (!/^[a-z]+-\d{2}@example\.test$/.test(email)) {
      rules.push("email-not-synthetic");
    }
    const givenName = accountName.exec(fullName)?.[1];
    if (givenName === undefined || !isListedName(givenName)) {
      rules.push("name-not-in-list");
    }
    if (forbidden.some((name) => folded(fullName).includes(name))) {
      rules.push("forbidden-name");
    }
    if (!placeholderAvatar.test(avatarPath)) {
      rules.push("avatar-not-placeholder");
    }
    return rules.map((rule) => ({ path: `built account ${index + 1}`, line: null, rule }));
  });
}

/** Paths relative to the root, with "/" on every system. Hidden entries and symbolic links are not followed. */
function filesUnder(root, folder) {
  return readdirSync(path.join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    const entryPath = `${folder}/${entry.name}`;
    if (entry.name.startsWith(".") || entry.name === "node_modules") {
      return [];
    }
    if (entry.isDirectory()) {
      return filesUnder(root, entryPath);
    }
    return entry.isFile() ? [entryPath] : [];
  });
}

/**
 * @param {string} root
 * @param {readonly string[]} [forbiddenNames]
 * @returns {{ filesRead: number, findings: Finding[] }}
 */
export function scanProject(root, forbiddenNames = []) {
  const missing = photoRoots.filter((folder) => !existsSync(path.join(root, folder)));
  if (missing.length > 0) {
    throw new Error(`Folders not found, so nothing was checked: ${missing.join(", ")}`);
  }

  const textPaths = textRoots.flatMap((folder) => filesUnder(root, folder)).filter((file) => textFile.test(file));
  const photos = photoRoots
    .flatMap((folder) => filesUnder(root, folder))
    .filter((file) => photoFile.test(file) && !file.startsWith(screenshotFolder));
  return {
    filesRead: textPaths.length,
    findings: [
      ...textPaths.flatMap((file) =>
        findInText({ path: file, text: readFileSync(path.join(root, file), "utf8") }, forbiddenNames),
      ),
      ...photos.map((file) => ({ path: file, line: null, rule: "photo-file" })),
    ],
  };
}
