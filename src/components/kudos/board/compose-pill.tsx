"use client";

import { useAppModals } from "../../../features/modals/app-modal-context";
import { PencilIcon } from "../../shared/placeholder-icons";

export type ComposePillProps = {
  /** "Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?" in the current language. */
  label: string;
};

/** The pill of the banner (row A.1): a button that asks the shared modal state for the compose modal. */
export function ComposePill({ label }: ComposePillProps) {
  const { open } = useAppModals();

  return (
    <button
      type="button"
      onClick={() => open("compose")}
      className="flex min-h-[72px] w-full max-w-[738px] items-center gap-2 rounded-(--saa-radius-68) border border-(--saa-color-border) bg-(--saa-color-button-secondary-bg) px-4 py-6 text-left text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-label) hover:bg-[rgba(255,234,158,0.4)]"
    >
      <PencilIcon className="shrink-0" />
      <span className="min-w-0">{label}</span>
    </button>
  );
}
