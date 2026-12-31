"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";
import { createPortal } from "react-dom";

import { useAppModals } from "@/features/modals/app-modal-context";
import { openSecretBoxAction } from "@/features/secret-box/open-secret-box-action";

import { SecretBoxDialog, type SecretBoxDialogLabels } from "./secret-box-dialog";
import { useSecretBoxOpening, type SecretBoxMessages } from "./use-secret-box-opening";

export type SecretBoxModalMountProps = {
  /** From the same read as the gift button of this page, so the two never disagree. */
  boxesUnopened: number;
  labels: SecretBoxDialogLabels;
  messages: SecretBoxMessages;
};

/** Shows the secret box modal while the shared modal state says "secret-box", and refreshes the page behind it. */
export function SecretBoxModalMount({ boxesUnopened, labels, messages }: SecretBoxModalMountProps) {
  const { openModal, close } = useAppModals();
  const router = useRouter();
  const isShown = openModal === "secret-box";
  const refreshPage = useCallback(() => router.refresh(), [router]);
  const { answer, isOpening, openOne, forgetAnswer } = useSecretBoxOpening(
    isShown,
    openSecretBoxAction,
    messages,
    refreshPage,
  );

  // The browser's back button can remove this page while the dialog is open. The next gift page must not open with it.
  useEffect(() => (isShown ? close : undefined), [isShown, close]);

  if (!isShown) {
    return null;
  }

  const closeDialog = () => {
    forgetAnswer();
    close();
  };
  // At the body: the sidebar and the page are stacking contexts below the fixed header.
  return createPortal(
    <SecretBoxDialog
      boxesLeft={answer.boxesLeft ?? boxesUnopened}
      receivedBadge={answer.receivedBadge}
      isOpening={isOpening}
      errorMessage={answer.errorMessage}
      labels={labels}
      onOpenBox={openOne}
      onClose={closeDialog}
    />,
    document.body,
  );
}
