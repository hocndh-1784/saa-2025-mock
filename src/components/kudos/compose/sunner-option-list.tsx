import Image from "next/image";

import type { SunnerHit } from "../../../features/sunners/search-sunners-query";
import { UserIcon } from "../../shared/placeholder-icons";
import { composeListRow, composeListSurface } from "./compose-styles";

export type SunnerOptionListProps = {
  id: string;
  label: string;
  hits: readonly SunnerHit[];
  activeIndex: number;
  onChoose: (sunner: SunnerHit) => void;
};

export const sunnerOptionId = (listId: string, index: number) => `${listId}-option-${index}`;

/** The Sunners a search found. A press keeps the focus where it is, so the field or the editor keeps its caret. */
export function SunnerOptionList({ id, label, hits, activeIndex, onChoose }: SunnerOptionListProps) {
  return (
    <ul
      id={id}
      role="listbox"
      aria-label={label}
      className={`absolute top-full left-0 z-20 mt-1 max-h-72 w-full overflow-y-auto ${composeListSurface}`}
    >
      {hits.map((sunner, index) => (
        <li
          key={sunner.id}
          id={sunnerOptionId(id, index)}
          role="option"
          aria-selected={index === activeIndex}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChoose(sunner)}
          className={`cursor-pointer justify-start! ${composeListRow} ${index === activeIndex ? "bg-(--saa-color-menu-item-selected-bg)" : ""}`}
        >
          {sunner.avatarUrl === "" ? (
            <UserIcon className="size-6 shrink-0" />
          ) : (
            <Image
              src={sunner.avatarUrl}
              alt=""
              width={24}
              height={24}
              unoptimized
              className="size-6 shrink-0 rounded-full bg-[#eee] object-cover"
            />
          )}
          <span className="min-w-0 break-words">{sunner.name}</span>
        </li>
      ))}
    </ul>
  );
}
