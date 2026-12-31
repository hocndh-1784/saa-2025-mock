"use client";

import { useAppModals } from "@/features/modals/app-modal-context";

import type { RulesCopy } from "./rules-copy";
import { RulesPanel } from "./rules-panel";

/** Shows the rules panel while the shared modal state says "rules". */
export function RulesModalMount({ copy }: { copy: RulesCopy }) {
  const { openModal, open, close } = useAppModals();

  if (openModal !== "rules") {
    return null;
  }
  return <RulesPanel copy={copy} onClose={close} onWriteKudos={() => open("compose")} />;
}
