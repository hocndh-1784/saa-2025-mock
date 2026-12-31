// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { BadgeCollection } from "./badge-collection";

// Screen 3FoIx6ALVb, rows A.3 and B2 to B7, and the database note on row A:
// a badge not yet received from a secret box is grey.

const title = "Bộ sưu tập icon của tôi";
const badgeNames = [
  "Stay Gold",
  "Flow to Horizon",
  "Beyond the Boundary",
  "Root Further",
  "Touch of Light",
  "Revival",
];

/** Each slot as [badge name, drawn in colour]. The assertion fails while the component renders nothing. */
function slots(): Array<[string, string | null]> {
  const list = screen.queryByRole("list", { name: title });
  expect(list, `a list named "${title}"`).not.toBeNull();
  return within(list as HTMLElement)
    .getAllByRole("listitem")
    .map((slot) => [
      within(slot).getByRole("img").getAttribute("alt") ?? within(slot).getByRole("img").getAttribute("aria-label") ?? "",
      slot.getAttribute("data-collected"),
    ]);
}

afterEach(cleanup);

describe("BadgeCollection (PF-2)", () => {
  it("draws every badge once and in order, and only the received ones in colour", () => {
    render(<BadgeCollection title={title} badgeNames={badgeNames} collectedNames={["Touch of Light", "Stay Gold"]} />);

    expect(slots()).toEqual([
      ["Stay Gold", "true"],
      ["Flow to Horizon", "false"],
      ["Beyond the Boundary", "false"],
      ["Root Further", "false"],
      ["Touch of Light", "true"],
      ["Revival", "false"],
    ]);
  });

  it("keeps six slots when one badge was received twice", () => {
    render(<BadgeCollection title={title} badgeNames={badgeNames} collectedNames={["Revival", "Revival"]} />);

    expect(slots()).toHaveLength(badgeNames.length);
    expect(slots().filter(([, collected]) => collected === "true")).toEqual([["Revival", "true"]]);
  });

  it("draws all six grey for a person who has received none", () => {
    render(<BadgeCollection title={title} badgeNames={badgeNames} collectedNames={[]} />);

    expect(slots().map(([, collected]) => collected)).toEqual(badgeNames.map(() => "false"));
  });
});
