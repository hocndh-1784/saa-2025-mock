// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AwardsSectionHeading } from "./awards-section-heading";

afterEach(cleanup);

describe("AwardsSectionHeading", () => {
  it("shows the section title as a heading", () => {
    render(<AwardsSectionHeading />);

    expect(screen.getByRole("heading", { name: "Hệ thống giải thưởng" })).toBeTruthy();
  });

  it("shows the caption above the title", () => {
    render(<AwardsSectionHeading />);

    expect(screen.getByText("Sun* annual awards 2025")).toBeTruthy();
  });
});
