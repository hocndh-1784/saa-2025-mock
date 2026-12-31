import { createPortal } from "react-dom";

import type { AddLinkInput, AddLinkValidationCode } from "../../../features/kudos/rich-text/add-link-schema";
import { LinkDialog } from "../link-dialog/link-dialog";
import type { ComposeCopy } from "./compose-copy";

export type EditorLinkDialogProps = {
  copy: ComposeCopy;
  messages: Record<AddLinkValidationCode, string>;
  /** The link to insert, or null after "Hủy" or Escape. */
  onClose: (link: AddLinkInput | null) => void;
};

/** The link dialog above the compose modal, outside its scrolling panel. */
export function EditorLinkDialog({ copy, messages, onClose }: EditorLinkDialogProps) {
  return createPortal(
    <LinkDialog
      labels={{ title: copy.linkTitle, text: copy.linkText, url: copy.linkUrl, cancel: copy.cancel, save: copy.linkSave }}
      messages={messages}
      onCancel={() => onClose(null)}
      onSave={onClose}
    />,
    document.body,
  );
}
