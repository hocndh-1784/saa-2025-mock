import type { ReactNode } from "react";

export type BoardSectionHeadingProps = {
  /** The id a region uses in `aria-labelledby` to take the title as its name. */
  titleId: string;
  caption: string;
  title: string;
  /** Controls drawn on the title row, such as the two filters. */
  children?: ReactNode;
};

/** Caption, divider and title of one board section (rows B.1 and C.1). */
export function BoardSectionHeading({ titleId, caption, title, children }: BoardSectionHeadingProps) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-(length:--saa-type-24-size) leading-(--saa-type-24-line)">{caption}</p>
      <div className="h-px w-full bg-(--saa-color-divider)" />
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h2
          id={titleId}
          className="min-w-0 text-(length:--saa-type-28-size) leading-(--saa-type-28-line) text-(--saa-color-text-primary-1) md:text-(length:--saa-type-57-size) md:leading-(--saa-type-57-line) md:tracking-(--saa-type-57-tracking)"
        >
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}
