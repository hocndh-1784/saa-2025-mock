/** The gold focus ring of the app cannot be seen on the light card, so controls on a card use the dark text colour. */
export const cardFocusRing = "focus-visible:outline-(--saa-color-button-primary-text)";

export const cardLabelText =
  "text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-label)";

export const cardBodyText =
  "text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-body)";

export const cardActionButton = `flex h-14 items-center gap-1 rounded-(--saa-radius-4) px-2 whitespace-nowrap hover:bg-[rgba(255,234,158,0.4)] sm:px-4 ${cardLabelText} ${cardFocusRing}`;

export const cardDivider = "h-px w-full shrink-0 border-0 bg-(--saa-color-text-primary-1)";
