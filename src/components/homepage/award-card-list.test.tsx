// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AwardCardList, type AwardCard } from "./award-card-list";

const topTalent: AwardCard = {
  title: "Top Talent",
  description: "Vinh danh top cá nhân xuất sắc trên mọi phương diện",
  imageSrc: "/placeholders/award-top-talent.svg",
};
const topProject: AwardCard = {
  title: "Top Project",
  imageSrc: "/placeholders/award-top-project.svg",
};

afterEach(cleanup);

describe("AwardCardList", () => {
  it("renders one list item per award, in the order given", () => {
    render(<AwardCardList awards={[topTalent, topProject]} />);

    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByRole("heading", { name: "Top Talent" })).toBeTruthy();
    expect(within(items[1]).getByRole("heading", { name: "Top Project" })).toBeTruthy();
  });

  it("gives each card an image named after the award", () => {
    render(<AwardCardList awards={[topTalent, topProject]} />);

    expect(screen.getByRole("img", { name: "Top Talent" }).getAttribute("src")).toBe(
      topTalent.imageSrc,
    );
    expect(screen.getByRole("img", { name: "Top Project" }).getAttribute("src")).toBe(
      topProject.imageSrc,
    );
  });

  it("shows the short description inside its own card", () => {
    render(<AwardCardList awards={[topTalent, topProject]} />);

    const [first, second] = screen.getAllByRole("listitem");
    expect(
      within(first).getByText("Vinh danh top cá nhân xuất sắc trên mọi phương diện"),
    ).toBeTruthy();
    expect(
      within(second).queryByText("Vinh danh top cá nhân xuất sắc trên mọi phương diện"),
    ).toBeNull();
  });
});
