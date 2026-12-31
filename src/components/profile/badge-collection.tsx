import Image from "next/image";
import { useId } from "react";

import { badgeImageSrc } from "../../lib/badges/badge-catalog";

export type BadgeCollectionProps = {
  title: string;
  /** Every badge there is, in the order of the slots. */
  badgeNames: readonly string[];
  /** One entry per opened box, so a name may come more than once. */
  collectedNames: readonly string[];
};

/** The badge slots of a person. A badge not yet received from a secret box is grey. */
export function BadgeCollection({ title, badgeNames, collectedNames }: BadgeCollectionProps) {
  const titleId = useId();
  const collected = new Set(collectedNames);

  return (
    <div className="flex w-full flex-col items-center gap-8">
      <ul aria-labelledby={titleId} className="flex flex-wrap items-center justify-center gap-4">
        {badgeNames.map((name) => {
          const isCollected = collected.has(name);
          return (
            <li key={name} data-collected={isCollected} className="size-16 shrink-0">
              <Image
                src={badgeImageSrc(name)}
                alt={name}
                width={64}
                height={64}
                unoptimized
                className={`size-full rounded-full ${isCollected ? "" : "opacity-50 grayscale"}`}
              />
            </li>
          );
        })}
      </ul>
      <p id={titleId} className="text-center text-(length:--saa-type-22-size) leading-(--saa-type-22-line)">
        {title}
      </p>
    </div>
  );
}
