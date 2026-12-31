"use client";

import { ChevronDownIcon } from "../../shared/placeholder-icons";
import { useDisclosureMenu } from "../../shell/use-disclosure-menu";

export type KudoFilterOption = { value: string; label: string };

export type KudoFilterDropdownProps = {
  /** Shown on the button while no value is chosen: "Hashtag" or "Phòng ban". */
  label: string;
  options: readonly KudoFilterOption[];
  selected: string | null;
  /** Receives the clicked value, or null when the chosen value is clicked again. */
  onSelect: (value: string | null) => void;
};

const labelText =
  "text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-label)";
const choiceStyle =
  "focus-ring-inside flex h-14 w-full shrink-0 items-center rounded-(--saa-radius-4) p-4 text-left whitespace-nowrap hover:bg-(--saa-color-button-secondary-bg) aria-pressed:bg-(--saa-color-button-secondary-bg) aria-pressed:[text-shadow:var(--saa-shadow-selected-text)]";

/**
 * One filter of the board as a disclosure menu, like the menus of the header.
 * One value at most: the chosen row carries `aria-pressed="true"`, and a click
 * on it clears the filter.
 */
export function KudoFilterDropdown({ label, options, selected, onSelect }: KudoFilterDropdownProps) {
  const { wrapperRef, buttonRef, isOpen, panelId, toggle, closeAndFocusButton } = useDisclosureMenu();
  const chosen = options.find((option) => option.value === selected);

  const choose = (value: string) => {
    closeAndFocusButton();
    onSelect(value === selected ? null : value);
  };

  return (
    <div ref={wrapperRef} className={`relative max-w-full min-w-0 ${labelText}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={toggle}
        className="flex h-14 max-w-full items-center gap-2 rounded-(--saa-radius-4) border border-(--saa-color-border) bg-(--saa-color-button-secondary-bg) p-4 hover:bg-[rgba(255,234,158,0.4)]"
      >
        <span className="truncate">{chosen?.label ?? label}</span>
        <ChevronDownIcon className="shrink-0" />
      </button>
      <div
        id={panelId}
        hidden={!isOpen}
        className="absolute top-full left-0 z-50 mt-1 flex max-h-[348px] max-w-[calc(100vw-2rem)] min-w-full flex-col overflow-y-auto rounded-(--saa-radius-8) border border-(--saa-color-border) bg-(--saa-color-container-2) p-1.5"
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === selected}
            onClick={() => choose(option.value)}
            className={choiceStyle}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
