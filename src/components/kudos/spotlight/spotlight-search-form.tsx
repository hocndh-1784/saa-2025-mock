"use client";

import type { SubmitEvent } from "react";

import { SearchIcon } from "./spotlight-icons";

export type SpotlightSearchFormProps = {
  /** Placeholder of the field and accessible name of the field and of the icon button. */
  label: string;
  /** Called with the text of the field on Enter and on a click on the icon. */
  onSearch: (text: string) => void;
};

const fieldName = "spotlight-search";
const searchMaxLength = 100;

export function SpotlightSearchForm({ label, onSearch }: SpotlightSearchFormProps) {
  function search(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get(fieldName);
    onSearch(typeof text === "string" ? text : "");
  }

  return (
    <form
      role="search"
      onSubmit={search}
      className="flex h-10 w-full max-w-[219px] items-center gap-1.5 justify-self-center rounded-[46px] border border-(--saa-color-border) bg-(--saa-color-button-secondary-bg) pr-3 pl-1 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-(color:--saa-color-text-primary-1) sm:justify-self-start"
    >
      <button
        type="submit"
        aria-label={label}
        className="focus-ring-inside flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-(--saa-color-button-secondary-bg)"
      >
        <SearchIcon />
      </button>
      <input
        type="search"
        name={fieldName}
        aria-label={label}
        placeholder={label}
        maxLength={searchMaxLength}
        autoComplete="off"
        enterKeyHint="search"
        className="min-w-0 flex-1 bg-transparent text-[11px] leading-4 font-medium tracking-[0.1px] text-(--saa-color-text-secondary-1) outline-none placeholder:text-(--saa-color-text-secondary-1)"
      />
    </form>
  );
}
