import Image from "next/image";

import { BadgeCollection, type BadgeCollectionProps } from "./badge-collection";

export type ProfileOwnerInfoProps = {
  fullName: string;
  avatarUrl: string;
  /** Null when it could not be read: the line is left out. */
  departmentCode: string | null;
  badges: BadgeCollectionProps;
};

const nameId = "profile-owner-name";

/**
 * Avatar, name, department and badges of the signed-in person (row A). The
 * hero badge of the frame is not drawn, because no query gives the number of
 * distinct senders it depends on (D-179).
 */
export function ProfileOwnerInfo({ fullName, avatarUrl, departmentCode, badges }: ProfileOwnerInfoProps) {
  return (
    <section aria-labelledby={nameId} className="flex w-full flex-col items-center gap-8">
      <Image
        src={avatarUrl}
        alt=""
        width={200}
        height={200}
        unoptimized
        className="size-32 rounded-full border-4 border-(--saa-color-text-secondary-1) object-cover sm:size-[200px]"
      />
      <div className="flex max-w-full flex-col items-center gap-2 text-center">
        <h1
          id={nameId}
          className="max-w-full text-(length:--saa-type-28-size) leading-(--saa-type-28-line) break-words text-(--saa-color-text-primary-1) sm:text-(length:--saa-type-36-size) sm:leading-(--saa-type-36-line)"
        >
          {fullName}
        </h1>
        {departmentCode !== null ? (
          <p className="text-(length:--saa-type-22-size) leading-(--saa-type-22-line)">{departmentCode}</p>
        ) : null}
      </div>
      <BadgeCollection {...badges} />
    </section>
  );
}
