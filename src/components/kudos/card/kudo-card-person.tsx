"use client";

import Image from "next/image";

import type { KudoPerson } from "../../../features/kudos/kudo-card-types";
import { useComingSoon } from "../../../lib/navigation/use-coming-soon";
import { UserIcon } from "../../shared/placeholder-icons";
import { KudoCardStars } from "./kudo-card-stars";
import { cardFocusRing, cardLabelText } from "./kudo-card-styles";

export type KudoCardPersonProps = {
  /** Null for the sender of an anonymous kudos: nothing of that person is shown. */
  person: KudoPerson | null;
  /** The nickname or the "anonymous" label, shown when `person` is null. */
  anonymousName: string;
  isViewer: boolean;
  starSentences: readonly [string, string, string];
};

const block = "flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center";
const face = "flex max-w-full min-w-0 flex-col items-center gap-[13px]";
const control = `group/person rounded-(--saa-radius-4) ${face} ${cardFocusRing}`;
const avatarFrame =
  "size-16 shrink-0 rounded-full border-[1.869px] border-(--saa-color-text-secondary-1) bg-[#eee] object-cover";
const placeholderAvatar = `flex items-center justify-center text-(--saa-color-text-secondary-2) ${avatarFrame}`;
const nameText = `max-w-full break-words ${cardLabelText}`;

export function KudoCardPerson({ person, anonymousName, isViewer, starSentences }: KudoCardPersonProps) {
  const showComingSoon = useComingSoon();

  if (person === null) {
    return (
      <div className={block}>
        <div className={face}>
          <span className={placeholderAvatar}>
            <UserIcon />
          </span>
          <span className={nameText}>{anonymousName}</span>
        </div>
      </div>
    );
  }

  const avatarAndName = (
    <>
      {person.avatarUrl === "" ? (
        <span className={placeholderAvatar}>
          <UserIcon />
        </span>
      ) : (
        <Image
          src={person.avatarUrl}
          alt=""
          width={64}
          height={64}
          unoptimized
          className={`${avatarFrame} group-hover/person:border-(--saa-color-text-primary-1)`}
        />
      )}
      <span className={nameText}>{person.name}</span>
    </>
  );

  return (
    <div className={block}>
      {isViewer ? (
        <a href="/profile" className={control}>
          {avatarAndName}
        </a>
      ) : (
        <button type="button" onClick={showComingSoon} className={control}>
          {avatarAndName}
        </button>
      )}
      <div className="flex max-w-full flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-(length:--saa-type-14-size) leading-(--saa-type-14-line) tracking-(--saa-type-14-tracking) text-(--saa-color-text-secondary-2)">
        <span className="break-all">{person.departmentCode}</span>
        <KudoCardStars level={person.starLevel} sentences={starSentences} />
      </div>
    </div>
  );
}
