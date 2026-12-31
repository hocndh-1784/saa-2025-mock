import type { ReactNode } from "react";

export const spotlightFrameStyle =
  "flex h-[548px] w-full min-w-0 flex-col overflow-hidden rounded-(--saa-radius-24) border border-(--saa-color-border) md:rounded-[47px]";

/** The Spotlight frame with one sentence in it: loading, or a failed read. */
export function SpotlightNotice({ children }: { children: ReactNode }) {
  return (
    <div className={`${spotlightFrameStyle} items-center justify-center p-6`}>
      <p className="text-center text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-label)">
        {children}
      </p>
    </div>
  );
}
