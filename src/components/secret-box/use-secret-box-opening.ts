"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { KudoActionResult } from "@/features/kudos/kudo-action-result";
import type { SecretBoxOpening } from "@/features/secret-box/open-secret-box";

export type SecretBoxMessages = { notSignedIn: string; profileRequired: string; unexpected: string };

type LatestAnswer = {
  /** The count the server gave with its last answer, or null while the count of the page still holds. */
  boxesLeft: number | null;
  receivedBadge: string | null;
  errorMessage: string | null;
};

const noAnswer: LatestAnswer = { boxesLeft: null, receivedBadge: null, errorMessage: null };

function answerOf(result: KudoActionResult<SecretBoxOpening> | null, messages: SecretBoxMessages) {
  return (previous: LatestAnswer): LatestAnswer => {
    if (result?.ok) {
      return { boxesLeft: result.data.boxesLeft, receivedBadge: result.data.badgeName, errorMessage: null };
    }
    if (result?.error === "no_unopened_box") {
      return { boxesLeft: 0, receivedBadge: null, errorMessage: null };
    }
    const errorMessage =
      result?.error === "not_signed_in"
        ? messages.notSignedIn
        : result?.error === "profile_required"
          ? messages.profileRequired
          : messages.unexpected;
    return { ...previous, errorMessage };
  };
}

/**
 * State of the secret box modal. The hook outlives the dialog, so a request
 * still running when the dialog is closed keeps the box locked if it is opened
 * again. A ref holds that lock, because two clicks can come before React has
 * rendered the first. Every answer calls `onAnswer`, also a lost one: the
 * server may have opened a box before the connection broke.
 */
export function useSecretBoxOpening(
  isShown: boolean,
  openBox: () => Promise<KudoActionResult<SecretBoxOpening>>,
  messages: SecretBoxMessages,
  onAnswer: () => void,
) {
  const [answer, setAnswer] = useState<LatestAnswer>(noAnswer);
  const [isOpening, setIsOpening] = useState(false);
  const isRequesting = useRef(false);
  const isShownNow = useRef(isShown);

  useEffect(() => {
    isShownNow.current = isShown;
  }, [isShown]);

  const openOne = useCallback(async () => {
    if (isRequesting.current) {
      return;
    }
    isRequesting.current = true;
    setIsOpening(true);
    const result = await openBox().catch(() => null);
    isRequesting.current = false;
    setIsOpening(false);
    if (isShownNow.current) {
      setAnswer(answerOf(result, messages));
    }
    onAnswer();
  }, [openBox, messages, onAnswer]);

  const forgetAnswer = useCallback(() => setAnswer(noAnswer), []);

  return { answer, isOpening, openOne, forgetAnswer };
}
