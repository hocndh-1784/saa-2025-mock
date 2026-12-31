export type AwardsSectionHeadingProps = {
  /** Both default to the Vietnamese strings of the spec. */
  caption?: string;
  title?: string;
  /** 1 on the awards page, where this is the page heading. */
  headingLevel?: 1 | 2;
};

export function AwardsSectionHeading({
  caption = "Sun* annual awards 2025",
  title = "Hệ thống giải thưởng",
  headingLevel = 2,
}: AwardsSectionHeadingProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";

  return (
    <div className="flex flex-col gap-4 font-bold">
      <p className="text-(length:--saa-type-24-size) leading-(--saa-type-24-line) text-(--saa-color-text-secondary-1)">
        {caption}
      </p>
      <hr className="h-px border-0 bg-(--saa-color-divider)" />
      <Heading className="text-(length:--saa-type-28-size) leading-(--saa-type-28-line) text-(--saa-color-text-primary-1) md:text-(length:--saa-type-57-size) md:leading-(--saa-type-57-line) md:tracking-(--saa-type-57-tracking)">
        {title}
      </Heading>
    </div>
  );
}
