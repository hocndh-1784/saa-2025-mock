import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { buildSyntheticAccounts } from "./lib/build-synthetic-accounts.mjs";
import { findInAccounts, findInText, scanProject, textRoots } from "./lib/find-non-synthetic-data.mjs";

// The bad values are put together here, because the check also reads this file.
const address = (local, domain) => [local, domain].join("@");
const realLookingEmail = address("someone", "company.example");
const unlistedName = ["Sunner", "Zed", "01"].join(" ");
const forbiddenName = ["Đặng", "Mẫu", "Thử"].join(" ");

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const script = fileURLToPath(new URL("./check-synthetic-only.mjs", import.meta.url));
const rulesIn = (filePath, text, forbidden) => findInText({ path: filePath, text }, forbidden).map(({ rule }) => rule);

describe("findInText", () => {
  it("accepts example.test addresses, addresses built from a template and listed names", () => {
    const text = `${address("sunner-01", "example.test")} \${label}${address("", "example.test")} Sunner An 01`;

    expect(rulesIn("tests/fixtures/people.ts", text)).toEqual([]);
  });

  it("refuses any other domain in a fixture, in a seed script, in docs and behind a template", () => {
    for (const file of ["tests/fixtures/people.ts", "scripts/seed.mjs", "docs/setup.md", "src/page.tsx"]) {
      expect(rulesIn(file, realLookingEmail), file).toEqual(["email-not-synthetic"]);
      expect(rulesIn(file, `\${label}${address("", "company.example")}`), file).toEqual(["email-not-synthetic"]);
    }
  });

  it("allows a hostile address on a reserved .test domain in a test, but not in a fixture", () => {
    const hostile = address("sunner-01", "example.test.evil.test");

    expect(rulesIn("src/auth/origin.test.ts", hostile)).toEqual([]);
    expect(rulesIn("scripts/lib/url.test.mjs", hostile)).toEqual([]);
    expect(rulesIn("tests/fixtures/people.ts", hostile)).toEqual(["email-not-synthetic"]);
  });

  it("refuses a domain that only contains .test", () => {
    expect(rulesIn("src/auth/origin.test.ts", address("a", "example.test.company.example"))).toEqual([
      "email-not-synthetic",
    ]);
  });

  it("does not take a loopback address or a package version for an email", () => {
    expect(rulesIn("docs/setup.md", `${address("user:pass", "127.0.0.1")} ${address("next", "16.5.3")}`)).toEqual([]);
  });

  it("refuses a labelled name outside the list and gives its line without the text", () => {
    const findings = findInText({ path: "docs/setup.md", text: `first\n${unlistedName}` });

    expect(findings).toEqual([{ path: "docs/setup.md", line: 2, rule: "name-not-in-list" }]);
    expect(JSON.stringify(findings)).not.toContain("Zed");
  });

  it("finds a forbidden name in any case and without its diacritics, and ignores an empty one", () => {
    expect(rulesIn("docs/setup.md", `by ${forbiddenName.toUpperCase()}`, [forbiddenName])).toEqual(["forbidden-name"]);
    expect(rulesIn("docs/setup.md", ["dang", "mau", "thu"].join(" "), [forbiddenName])).toEqual(["forbidden-name"]);
    expect(rulesIn("docs/setup.md", "plain text", ["", "  "])).toEqual([]);
  });
});

describe("findInAccounts", () => {
  it("accepts the accounts the seed builds", () => {
    expect(findInAccounts(buildSyntheticAccounts())).toEqual([]);
  });

  it("refuses a real address, an unlisted or free-form name and an avatar that is no placeholder", () => {
    const [good] = buildSyntheticAccounts();
    const rulesOf = (change) => findInAccounts([{ ...good, ...change }]).map(({ rule }) => rule);

    expect(rulesOf({ email: realLookingEmail })).toEqual(["email-not-synthetic"]);
    expect(rulesOf({ fullName: unlistedName })).toEqual(["name-not-in-list"]);
    expect(rulesOf({ fullName: forbiddenName })).toEqual(["name-not-in-list"]);
    expect(rulesOf({ avatarPath: "/photos/person.png" })).toEqual(["avatar-not-placeholder"]);
  });
});

describe("the project and the command", () => {
  let folder = "";

  beforeEach(() => {
    folder = mkdtempSync(path.join(tmpdir(), "synthetic-check-"));
    for (const root of ["public", ...textRoots]) {
      mkdirSync(path.join(folder, root), { recursive: true });
    }
  });

  afterEach(() => {
    rmSync(folder, { recursive: true, force: true });
  });

  const runIn = (cwd, forbidden = "") =>
    spawnSync(process.execPath, [script], {
      cwd,
      encoding: "utf8",
      env: { ...process.env, SYNTHETIC_CHECK_FORBIDDEN_NAMES: forbidden },
    });

  it("finds nothing in this project", () => {
    const { filesRead, findings } = scanProject(projectRoot);

    expect(findings).toEqual([]);
    expect(filesRead).toBeGreaterThan(100);
  });

  it("exits 1 for a bad fixture and a photo, and prints the places but not the values", () => {
    writeFileSync(path.join(folder, "docs/people.md"), `ok\n${realLookingEmail}\n`);
    writeFileSync(path.join(folder, "public/face.jpg"), "");

    const { status, stdout, stderr } = runIn(folder);

    expect(status).toBe(1);
    expect(stderr.trim().split("\n")).toEqual(["docs/people.md:2 email-not-synthetic", "public/face.jpg photo-file"]);
    expect(stdout + stderr).not.toContain("company.example");
  });

  it("exits 1 for a forbidden name without printing it, and says so when none was given", () => {
    writeFileSync(path.join(folder, "docs/people.md"), forbiddenName);

    const withName = runIn(folder, forbiddenName);
    const withoutName = runIn(folder);

    expect(withName.status).toBe(1);
    expect(withName.stdout + withName.stderr).not.toContain(forbiddenName);
    expect(withoutName.status).toBe(0);
    expect(withoutName.stdout).toContain("NOT CHECKED");
  });

  it("finds an email in a data file and any bitmap outside the folder of app screenshots", () => {
    mkdirSync(path.join(folder, "docs/local-demo-evidence"));
    writeFileSync(path.join(folder, "docs/local-demo-evidence/login.png"), "");
    writeFileSync(path.join(folder, "public/face.png"), "");
    writeFileSync(path.join(folder, "tests/people.csv"), realLookingEmail);

    expect(scanProject(folder).findings).toEqual([
      { path: "tests/people.csv", line: 1, rule: "email-not-synthetic" },
      { path: "public/face.png", line: null, rule: "photo-file" },
    ]);
  });

  it("does not read hidden files", () => {
    writeFileSync(path.join(folder, "docs/.env.local.md"), realLookingEmail);

    expect(scanProject(folder)).toEqual({ filesRead: 0, findings: [] });
  });

  it("exits 1 when a folder it should read is missing", () => {
    rmSync(path.join(folder, "messages"), { recursive: true });

    const { status, stderr } = runIn(folder);

    expect(status).toBe(1);
    expect(stderr).toContain("nothing was checked");
  });
});
