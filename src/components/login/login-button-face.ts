// Kept outside the client module: a server component that imports a value from
// a "use client" file gets a reference to it, not the value.

export const loginButtonLabel = "LOGIN With Google";

export const loginButtonStyle =
  "flex h-15 w-[305px] max-w-full items-center justify-between gap-2 rounded-(--saa-radius-8) bg-(--saa-color-button-primary-bg) px-6 py-4 text-(length:--saa-type-22-size) leading-(--saa-type-22-line) text-(--saa-color-button-primary-text) disabled:cursor-progress disabled:opacity-70";
