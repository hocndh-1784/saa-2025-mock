import { useCallback, useEffect, useRef, useState } from "react";

import type { ComposeActionHandlers } from "./compose-copy";
import type { ComposeErrorCode } from "./compose-error-message";

export type ComposeSend = {
  isSending: boolean;
  error: ComposeErrorCode | null;
  send: (input: unknown) => void;
};

/**
 * Sends one kudos at a time. The ref refuses a second call before the state
 * has rendered. This is the only guard against a double send: the server
 * stores a repeated request a second time.
 */
export function useComposeSend(
  sendKudo: ComposeActionHandlers["sendKudo"],
  onSent: (isStillOpen: boolean) => void,
): ComposeSend {
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<ComposeErrorCode | null>(null);
  const isRunning = useRef(false);
  const isOpen = useRef(true);

  useEffect(() => {
    // Strict Mode runs the cleanup once before the form is used.
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  const send = useCallback(
    (input: unknown) => {
      if (isRunning.current) {
        return;
      }
      isRunning.current = true;
      setIsSending(true);
      setError(null);
      void sendKudo(input)
        .then((result): ComposeErrorCode | null => (result.ok ? null : result.error))
        .catch((): ComposeErrorCode => "unexpected")
        .then((failure) => {
          if (failure === null) {
            onSent(isOpen.current);
            return;
          }
          isRunning.current = false;
          setIsSending(false);
          setError(failure);
        });
    },
    [sendKudo, onSent],
  );

  return { isSending, error, send };
}
