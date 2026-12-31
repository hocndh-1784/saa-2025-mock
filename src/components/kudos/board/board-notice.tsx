export type BoardNoticeProps = {
  text: string;
  /** A failed read is announced; an empty list is plain text. */
  isError?: boolean;
};

/** The sentence a board list shows in place of its cards. */
export function BoardNotice({ text, isError = false }: BoardNoticeProps) {
  return (
    <p
      role={isError ? "alert" : undefined}
      className="rounded-(--saa-radius-16) border border-(--saa-color-divider) px-6 py-10 text-center text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-body) text-(--saa-color-text-secondary-2)"
    >
      {text}
    </p>
  );
}
