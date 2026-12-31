// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Hashtag } from "../../../features/kudos/reference-list-queries";
import { sendKudoLimits } from "../../../features/kudos/send-kudo-schema";
import { isDisabled, isShownByRole, shownByRole, shownText } from "../compose/compose-test-queries";
import { HashtagPicker } from "./hashtag-picker";

// Screen p9zO-c4a4x (Dropdown list hashtag), rows A to D, and rows E to E.2 of
// screen ihQ26W78P2. The names are hashtags of the database list; nobody can
// type a new one (A-15). A row shows "#" and the name (row A.1). KC-6 does not
// say whether the list stays open after a choice, so every test shows the
// list again through `openList` before it reads or presses a row.

const hashtagNames = [
  "Toàn diện",
  "Giỏi chuyên môn",
  "Hiệu suất cao",
  "Truyền cảm hứng",
  "Cống hiến",
  "Aim High",
  "Be Agile",
];
const hashtags: Hashtag[] = hashtagNames.map((name, index) => ({ id: index + 1, name }));

const labels = {
  add: "+ Hashtag",
  limit: "Tối đa 5",
  list: "Hashtag",
  remove: (hashtagName: string) => `Xóa hashtag ${hashtagName}`,
};

type PickerWithStateProps = { startsWith: number[]; onChange: (selectedIds: number[]) => void };

/** Holds the selection as the compose form will, so a click shows its effect. */
function PickerWithState({ startsWith, onChange }: PickerWithStateProps) {
  const [selectedIds, setSelectedIds] = useState(startsWith);
  return (
    <HashtagPicker
      hashtags={hashtags}
      selectedIds={selectedIds}
      labels={labels}
      onChange={(next) => {
        onChange(next);
        setSelectedIds(next);
      }}
    />
  );
}

function renderPicker(startsWith: number[] = []) {
  const onChange = vi.fn<(selectedIds: number[]) => void>();
  render(<PickerWithState startsWith={startsWith} onChange={onChange} />);
  return { onChange, user: userEvent.setup() };
}

type Rendered = ReturnType<typeof renderPicker>;

const addButton = () => shownByRole<HTMLButtonElement>("button", labels.add);
const listIsShown = () => screen.queryByRole("listbox") !== null;
const row = (hashtag: Hashtag) => shownByRole("option", `#${hashtag.name}`);
const isSelected = (hashtag: Hashtag) => row(hashtag).getAttribute("aria-selected") === "true";
const chipIsShown = (hashtag: Hashtag) => isShownByRole("button", labels.remove(hashtag.name));
const lastSelection = (onChange: Rendered["onChange"]) =>
  [...(onChange.mock.calls.at(-1)?.[0] ?? [])].sort((a, b) => a - b);

/** Shows the list when the picker lets it be shown; at five a design may hide or disable the add control. */
async function openList(user: Rendered["user"]): Promise<boolean> {
  if (!listIsShown() && isShownByRole("button", labels.add) && !isDisabled(addButton())) {
    await user.click(addButton());
  }
  return listIsShown();
}

afterEach(cleanup);

describe("HashtagPicker (KC-6, A-15)", () => {
  it("opens from + Hashtag as a list of every hashtag, none selected", async () => {
    const { user } = renderPicker();
    shownText(labels.limit);
    expect(listIsShown()).toBe(false);

    await user.click(addButton());

    shownByRole("listbox", labels.list);
    const names = screen.queryAllByRole("option").map((option) => (option.textContent ?? "").trim());
    expect(names).toEqual(hashtags.map((hashtag) => `#${hashtag.name}`));
    expect(hashtags.some(isSelected)).toBe(false);
  });

  it("a click on a row selects it, shows its chip and reports the selection", async () => {
    const { onChange, user } = renderPicker([hashtags[0].id]);
    await user.click(addButton());

    await user.click(row(hashtags[2]));

    expect(lastSelection(onChange)).toEqual([hashtags[0].id, hashtags[2].id]);
    expect(chipIsShown(hashtags[2])).toBe(true);
    expect(await openList(user), "the list can be shown below five").toBe(true);
    expect(isSelected(hashtags[2])).toBe(true);
    expect(isSelected(hashtags[1])).toBe(false);
  });

  it("a click on a selected row, or on the x of its chip, takes the hashtag back", async () => {
    const { onChange, user } = renderPicker([hashtags[0].id, hashtags[1].id]);

    await user.click(shownByRole("button", labels.remove(hashtags[0].name)));
    expect(lastSelection(onChange)).toEqual([hashtags[1].id]);
    expect(chipIsShown(hashtags[0])).toBe(false);

    expect(await openList(user), "the list can be shown below five").toBe(true);
    await user.click(row(hashtags[1]));
    expect(lastSelection(onChange)).toEqual([]);
    expect(chipIsShown(hashtags[1])).toBe(false);
  });

  it("at five a sixth cannot be chosen: its row does not react, or the list cannot be shown", async () => {
    const four = hashtags.slice(0, sendKudoLimits.hashtagsMax - 1).map((hashtag) => hashtag.id);
    const { onChange, user } = renderPicker(four);
    await user.click(addButton());
    await user.click(row(hashtags[4]));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(chipIsShown(hashtags[4])).toBe(true);

    if (await openList(user)) {
      await user.click(row(hashtags[5]));
    }

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(chipIsShown(hashtags[5])).toBe(false);
  });

  it("from five, the removal of a chip lets another hashtag be chosen", async () => {
    const five = hashtags.slice(0, sendKudoLimits.hashtagsMax).map((hashtag) => hashtag.id);
    const { onChange, user } = renderPicker(five);
    expect(chipIsShown(hashtags[4])).toBe(true);

    await user.click(shownByRole("button", labels.remove(hashtags[4].name)));
    expect(lastSelection(onChange)).toEqual(five.slice(0, 4));

    expect(await openList(user), "the list can be shown below five").toBe(true);
    await user.click(row(hashtags[5]));
    expect(lastSelection(onChange)).toEqual([...five.slice(0, 4), hashtags[5].id]);
    expect(chipIsShown(hashtags[5])).toBe(true);
  });
});
