// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PrizeRecipientList } from "./prize-recipient-list";

// Screen MaZUn5xHXZ, rows D and D.3. The seed always holds prize rows, so the
// empty state cannot be reached in the browser run and is held here.

const title = "10 SUNNER NHẬN QUÀ MỚI NHẤT";
const emptyText = "Chưa có dữ liệu";

afterEach(cleanup);

describe("PrizeRecipientList (KB-17)", () => {
  it("shows its title and the empty text when there is no row", () => {
    render(<PrizeRecipientList title={title} emptyText={emptyText} recipients={[]} />);

    expect(screen.queryByText(emptyText), "the empty text is shown").not.toBeNull();
    expect(screen.queryByText(title), "the title stays above the empty text").not.toBeNull();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});
