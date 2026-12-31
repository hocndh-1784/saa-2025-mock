import { describe, expect, it } from "vitest";

import { parseKudoFilters, toggleFilterValue, type KudoFilterOptions } from "./kudo-filters";

const pad = (value: number) => String(value).padStart(2, "0");

const options: KudoFilterOptions = {
  hashtagIds: Array.from({ length: 13 }, (_, index) => index + 1),
  departmentCodes: Array.from({ length: 50 }, (_, index) => `DEPT-${pad(index + 1)}`),
};

const none = { hashtagId: null, departmentCode: null };
const hashtagOnly = (value: string) => new URLSearchParams([["hashtag", value]]);
const departmentOnly = (value: string) => new URLSearchParams([["department", value]]);

function expectHashtagDropped(value: string) {
  expect(parseKudoFilters(hashtagOnly(value), options)).toEqual(none);
  expect(parseKudoFilters(hashtagOnly("1"), options)).toEqual({ hashtagId: 1, departmentCode: null });
}

function expectDepartmentDropped(value: string) {
  expect(parseKudoFilters(departmentOnly(value), options)).toEqual(none);
  expect(parseKudoFilters(departmentOnly("DEPT-01"), options)).toEqual({ hashtagId: null, departmentCode: "DEPT-01" });
}

describe("parseKudoFilters (AC-S-01)", () => {
  it("keeps one known hashtag id and one known department code", () => {
    expect(parseKudoFilters(new URLSearchParams("hashtag=2&department=DEPT-03"), options)).toEqual({
      hashtagId: 2,
      departmentCode: "DEPT-03",
    });
  });

  it.each([
    ["a hashtag", "hashtag=13", { hashtagId: 13, departmentCode: null }],
    ["a department", "department=DEPT-50", { hashtagId: null, departmentCode: "DEPT-50" }],
  ])("accepts one known value alone: %s", (_label, query, expected) => {
    expect(parseKudoFilters(new URLSearchParams(query), options)).toEqual(expected);
  });

  it("drops an unknown value and keeps the other filter", () => {
    expect(parseKudoFilters(new URLSearchParams("hashtag=14&department=DEPT-03"), options)).toEqual({
      hashtagId: null,
      departmentCode: "DEPT-03",
    });
    expect(parseKudoFilters(new URLSearchParams("hashtag=2&department=DEPT-51"), options)).toEqual({
      hashtagId: 2,
      departmentCode: null,
    });
    expect(parseKudoFilters(new URLSearchParams("hashtag=2&department=DEPT-03"), options)).toEqual({
      hashtagId: 2,
      departmentCode: "DEPT-03",
    });
  });

  it("drops a repeated filter such as ?hashtag=1&hashtag=2", () => {
    expect(parseKudoFilters(new URLSearchParams("hashtag=1&hashtag=2"), options)).toEqual(none);
    expect(parseKudoFilters(new URLSearchParams("department=DEPT-01&department=DEPT-02"), options)).toEqual(none);
    expect(parseKudoFilters(hashtagOnly("1"), options)).toEqual({ hashtagId: 1, departmentCode: null });
  });

  it("drops an empty value", () => {
    expect(parseKudoFilters(new URLSearchParams("hashtag=&department="), options)).toEqual(none);
    expect(parseKudoFilters(hashtagOnly("1"), options)).toEqual({ hashtagId: 1, departmentCode: null });
  });

  it.each([
    "1abc",
    "1.5",
    "-1",
    "1e3",
    "0x1",
    " 1",
    "1 ",
    "1,id.eq.2",
    "01",
    "+1",
    "١",
    "1) or (true",
    "1".padEnd(1000, "0"),
  ])("drops the malformed hashtag %j", (value) => {
    expectHashtagDropped(value);
  });

  it.each([
    "DEPT-03)or(id=1",
    "DEPT-03' OR '1'='1",
    "DEPT-03 ",
    "dept-03",
    "DEPT-3",
  ])("drops the malformed department %j", (value) => {
    expectDepartmentDropped(value);
  });

  it("accepts the plain record form that Next passes to a page", () => {
    expect(parseKudoFilters({ hashtag: "2", department: "DEPT-03" }, options)).toEqual({
      hashtagId: 2,
      departmentCode: "DEPT-03",
    });
    expect(parseKudoFilters({ hashtag: undefined }, options)).toEqual(none);
    expect(parseKudoFilters({ hashtag: "1" }, options)).toEqual({ hashtagId: 1, departmentCode: null });
  });

  it("drops an array value in the record form", () => {
    expect(parseKudoFilters({ hashtag: ["1", "2"] }, options)).toEqual(none);
    expect(parseKudoFilters({ department: ["DEPT-01", "DEPT-02"] }, options)).toEqual(none);
    expect(parseKudoFilters({ hashtag: "1" }, options)).toEqual({ hashtagId: 1, departmentCode: null });
  });
});

describe("toggleFilterValue (KB-10)", () => {
  it("clears the filter when the same value is chosen again", () => {
    expect(toggleFilterValue(2, 2)).toBeNull();
    expect(toggleFilterValue(null, 2)).toBe(2);
    expect(toggleFilterValue("DEPT-03", "DEPT-03")).toBeNull();
  });

  it("replaces the value when another value is chosen", () => {
    expect(toggleFilterValue(2, 3)).toBe(3);
    expect(toggleFilterValue("DEPT-01", "DEPT-02")).toBe("DEPT-02");
  });

  it("selects the value when nothing is chosen yet", () => {
    expect(toggleFilterValue(null, "DEPT-03")).toBe("DEPT-03");
    expect(toggleFilterValue(null, 13)).toBe(13);
  });
});
