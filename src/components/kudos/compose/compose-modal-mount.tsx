"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

import type { Hashtag } from "@/features/kudos/reference-list-queries";
import { sendKudoAction } from "@/features/kudos/send-kudo-action";
import { uploadKudoImageAction } from "@/features/kudos/upload-kudo-image-action";
import { useAppModals } from "@/features/modals/app-modal-context";
import { searchSunnersAction } from "@/features/sunners/search-sunners-action";

import type { ComposeActionHandlers, ComposeCopy, ComposeMessages } from "./compose-copy";
import { ComposeModal } from "./compose-modal";

export type ComposeModalMountProps = {
  copy: ComposeCopy;
  messages: ComposeMessages;
  hashtags: readonly Hashtag[] | null;
};

const actions: ComposeActionHandlers = {
  searchSunners: searchSunnersAction,
  uploadImage: uploadKudoImageAction,
  sendKudo: sendKudoAction,
};

/** Shows the compose modal while the shared modal state says "compose", and refreshes the page after a send. */
export function ComposeModalMount({ copy, messages, hashtags }: ComposeModalMountProps) {
  const { openModal, close } = useAppModals();
  const router = useRouter();

  const onSent = useCallback(
    (isStillOpen: boolean) => {
      if (isStillOpen) {
        close();
      }
      router.refresh();
    },
    [close, router],
  );

  if (openModal !== "compose") {
    return null;
  }
  return (
    <ComposeModal copy={copy} messages={messages} hashtags={hashtags} actions={actions} onCancel={close} onSent={onSent} />
  );
}
