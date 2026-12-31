import type { SendKudoValue } from "../../../features/kudos/send-kudo-schema";
import { CloseIcon } from "../../shared/placeholder-icons";
import { SendIcon } from "./compose-icons";
import { composeCancelButton, composePrimaryButton } from "./compose-styles";

/** The three things "Gửi" waits for (row H.2 of screen ihQ26W78P2). */
export type ComposeDraft = Pick<SendKudoValue, "bodyText" | "hashtagIds"> & { receiverId: string | null };

export type ComposeActionsProps = {
  draft: ComposeDraft;
  isSending: boolean;
  /** True while something else must finish first, such as an upload that still runs. */
  isBlocked?: boolean;
  labels: { cancel: string; send: string };
  onCancel: () => void;
  onSend: () => void;
};

export function isDraftComplete(draft: ComposeDraft): boolean {
  return draft.receiverId !== null && draft.bodyText.trim() !== "" && draft.hashtagIds.length > 0;
}

export function ComposeActions({ draft, isSending, isBlocked = false, labels, onCancel, onSend }: ComposeActionsProps) {
  const cannotSend = isSending || isBlocked || !isDraftComplete(draft);

  return (
    <div className="flex items-stretch gap-4 sm:gap-6">
      <button type="button" onClick={onCancel} className={composeCancelButton}>
        {labels.cancel}
        <CloseIcon />
      </button>
      <button
        type="button"
        disabled={cannotSend}
        aria-busy={isSending ? "true" : undefined}
        onClick={() => {
          if (!cannotSend) {
            onSend();
          }
        }}
        className={composePrimaryButton}
      >
        {labels.send}
        <SendIcon />
      </button>
    </div>
  );
}
