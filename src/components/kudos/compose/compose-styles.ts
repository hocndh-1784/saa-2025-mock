/** The gold focus ring of the app cannot be seen on the light panel, so its controls use the dark text colour. */
export const composeFocusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--saa-color-button-primary-text)";

export const composeMask = "bg-[rgba(0,16,26,0.8)]";

export const composePanel =
  "flex w-full max-w-[752px] flex-col gap-8 rounded-(--saa-radius-24) bg-[#fff8e1] p-4 text-(--saa-color-button-primary-text) outline-none sm:p-10";

export const composeLabelText = "text-(length:--saa-type-22-size) leading-(--saa-type-22-line)";

export const composeFieldText =
  "text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-label)";

export const composeHintText =
  "text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-body)";

export const composeSmallText =
  "text-(length:--saa-type-14-size) leading-(--saa-type-14-line) tracking-(--saa-type-14-tracking)";

export const composeMuted = "text-(--saa-color-text-secondary-2)";

export const composeErrorText = `text-[#cf1322] ${composeSmallText}`;

export const composeInput = `h-14 w-full min-w-0 rounded-(--saa-radius-8) border border-(--saa-color-border) bg-white px-6 py-4 placeholder:text-(--saa-color-text-secondary-2) ${composeFieldText} ${composeFocusRing}`;

export const composeAddButton = `flex h-12 shrink-0 items-center gap-2 rounded-(--saa-radius-8) border border-(--saa-color-border) bg-white px-2 py-1 text-left text-[11px] leading-4 tracking-[0.5px] text-(--saa-color-text-secondary-2) ${composeFocusRing}`;

export const composeCancelButton = `flex shrink-0 items-center justify-center gap-2 rounded-(--saa-radius-4) border border-(--saa-color-border) bg-(--saa-color-button-secondary-bg) px-6 py-4 sm:px-10 ${composeFieldText} ${composeFocusRing}`;

export const composePrimaryButton = `flex h-[60px] min-w-0 flex-1 items-center justify-center gap-2 rounded-(--saa-radius-8) bg-(--saa-color-button-primary-bg) p-4 disabled:cursor-not-allowed disabled:opacity-50 ${composeLabelText} ${composeFocusRing}`;

/** A dropdown list on the dark surface of screen p9zO-c4a4x. */
export const composeListSurface =
  "flex flex-col gap-0.5 rounded-(--saa-radius-8) border border-(--saa-color-border) bg-(--saa-color-container-2) p-1.5 text-(--saa-color-text-secondary-1)";

export const composeListRow = `flex min-h-10 w-full items-center justify-between gap-2 rounded-[2px] px-4 text-left hover:bg-(--saa-color-menu-item-selected-bg) ${composeFieldText}`;
