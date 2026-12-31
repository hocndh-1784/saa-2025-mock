import Image from "next/image";
import { useId, useRef, useState, type KeyboardEvent } from "react";

import type { SunnerHit } from "../../../features/sunners/search-sunners-query";
import { ChevronDownIcon } from "../../shared/placeholder-icons";
import type { ComposeActionHandlers } from "./compose-copy";
import { composeErrorText, composeInput } from "./compose-styles";
import { SunnerOptionList, sunnerOptionId } from "./sunner-option-list";
import { usePopupEscape } from "./use-dialog-keys";
import { useSunnerSearch } from "./use-sunner-search";

export type RecipientFieldProps = {
  /** The id the label of the row points at. */
  id: string;
  label: string;
  placeholder: string;
  requiredMessage: string;
  chosen: SunnerHit | null;
  search: ComposeActionHandlers["searchSunners"];
  onChoose: (sunner: SunnerHit | null) => void;
};

/** Row B: a search for one Sunner. Typed text alone is no recipient; one of the results has to be chosen. */
export function RecipientField({ id, label, placeholder, requiredMessage, chosen, search, onChoose }: RecipientFieldProps) {
  const [text, setText] = useState("");
  const [isTouched, setIsTouched] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const { hits, request, clear } = useSunnerSearch(search);
  const active = Math.min(activeIndex, hits.length - 1);
  const isInvalid = isTouched && chosen === null;
  const hasAvatar = chosen !== null && chosen.avatarUrl !== "";
  usePopupEscape(wrapperRef, hits.length > 0, clear);

  const choose = (sunner: SunnerHit) => {
    setText(sunner.name);
    onChoose(sunner);
    clear();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (hits.length === 0 || event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((active + (event.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(hits[active]);
    }
  };

  return (
    <div ref={wrapperRef} className="relative min-w-0 flex-1">
      {hasAvatar ? (
        <Image
          src={chosen.avatarUrl}
          alt=""
          width={24}
          height={24}
          unoptimized
          className="pointer-events-none absolute top-4 left-6 size-6 rounded-full bg-[#eee] object-cover"
        />
      ) : null}
      <input
        id={id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={hits.length > 0}
        aria-controls={hits.length > 0 ? listId : undefined}
        aria-activedescendant={hits.length > 0 ? sunnerOptionId(listId, active) : undefined}
        aria-required="true"
        aria-invalid={isInvalid ? "true" : undefined}
        aria-describedby={isInvalid ? `${id}-error` : undefined}
        autoComplete="off"
        placeholder={placeholder}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setActiveIndex(0);
          if (chosen !== null) {
            onChoose(null);
          }
          request(event.target.value);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => {
          setIsTouched(true);
          clear();
        }}
        className={`pr-14 ${hasAvatar ? "pl-14" : ""} ${composeInput}`}
      />
      <ChevronDownIcon className="pointer-events-none absolute top-4 right-6" />
      {isInvalid ? (
        <p id={`${id}-error`} className={`absolute top-full left-0 mt-1 ${composeErrorText}`}>
          {requiredMessage}
        </p>
      ) : null}
      {hits.length > 0 ? (
        <SunnerOptionList id={listId} label={label} hits={hits} activeIndex={active} onChoose={choose} />
      ) : null}
    </div>
  );
}
