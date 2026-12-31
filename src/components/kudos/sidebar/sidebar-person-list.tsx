import Image from "next/image";
import type { ReactNode } from "react";

import { sidebarBodyTextStyle, sidebarPanelStyle, sidebarTitleTextStyle } from "./sidebar-panel-style";

export type SidebarPerson = {
  name: string;
  avatarUrl: string;
  /** What the row shows under the name. */
  detail: ReactNode;
};

export type SidebarPersonListProps = {
  title: string;
  /** Shown in place of the list when there is no row. */
  emptyText: string;
  people: readonly SidebarPerson[];
};

const fallbackAvatar = "/placeholders/avatar-01.svg";
const rowsShownWithoutScroll = 5;

export function SidebarPersonList({ title, emptyText, people }: SidebarPersonListProps) {
  return (
    <div className={`${sidebarPanelStyle} flex flex-col gap-4 py-6 pr-4 pl-6`}>
      <h3 className={`pr-2 text-center text-(--saa-color-text-primary-1) ${sidebarTitleTextStyle}`}>{title}</h3>
      {people.length === 0 ? (
        <p className={`pr-2 text-center ${sidebarBodyTextStyle}`}>{emptyText}</p>
      ) : (
        <ul
          aria-label={title}
          tabIndex={people.length > rowsShownWithoutScroll ? 0 : undefined}
          className="focus-ring-inside flex max-h-96 flex-col gap-4 overflow-y-auto pr-2"
        >
          {people.map((person, index) => (
            // A key is sent to the browser with the row, so it is the position and never a profile id.
            <li key={index} className="flex items-center gap-2">
              <Image
                src={person.avatarUrl || fallbackAvatar}
                alt=""
                width={64}
                height={64}
                unoptimized
                className="size-16 shrink-0 rounded-full border-[1.87px] border-(--saa-color-text-secondary-1)"
              />
              <div className="flex max-w-[230px] min-w-0 flex-1 flex-col gap-0.5">
                <p className={`break-words text-(--saa-color-text-primary-1) ${sidebarTitleTextStyle}`}>
                  {person.name}
                </p>
                {person.detail}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
