import { useId, useState } from "react";

import type { Hashtag } from "../../../features/kudos/reference-list-queries";
import { sendKudoLimits } from "../../../features/kudos/send-kudo-schema";
import type { SunnerHit } from "../../../features/sunners/search-sunners-query";
import { HashtagPicker } from "../hashtag-list/hashtag-picker";
import { AnonymousOption } from "./anonymous-option";
import { BodyEditor } from "./body-editor";
import { ComposeActions } from "./compose-actions";
import { fillTemplate, type ComposeActionHandlers, type ComposeCopy, type ComposeMessages } from "./compose-copy";
import { ComposeErrorMessage } from "./compose-error-message";
import { composeFieldText, composeInput, composeLabelText, composeMuted } from "./compose-styles";
import { ImageThumbnailList } from "./image-thumbnail-list";
import { RecipientField } from "./recipient-field";
import type { SerializedEditorBody } from "./serialize-editor-body";
import { useComposeImages } from "./use-compose-images";
import { useComposeSend } from "./use-compose-send";

export type ComposeFormProps = {
  copy: ComposeCopy;
  messages: ComposeMessages;
  /** The hashtags of the database, or null when they could not be read. */
  hashtags: readonly Hashtag[] | null;
  actions: ComposeActionHandlers;
  onCancel: () => void;
  onSent: (isStillOpen: boolean) => void;
};

const row = "flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4";
const rowLabel = `shrink-0 sm:w-[146px] ${composeLabelText}`;
const requiredStar = (
  <span aria-hidden="true" className="ml-0.5 text-(length:--saa-type-16-size) leading-5 text-[#cf1322]">
    *
  </span>
);

/** The fields of screen ihQ26W78P2. The sender is not among them: the server takes it from the session. */
export function ComposeForm({ copy, messages, hashtags, actions, onCancel, onSent }: ComposeFormProps) {
  const id = useId();
  const [recipient, setRecipient] = useState<SunnerHit | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState<SerializedEditorBody>({ body: null, text: "" });
  const [hashtagIds, setHashtagIds] = useState<number[]>([]);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [nickname, setNickname] = useState("");
  const pictures = useComposeImages(actions.uploadImage);
  const sending = useComposeSend(actions.sendKudo, onSent);

  const send = () => {
    pictures.clearError();
    sending.send({
      receiverId: recipient?.id ?? null,
      title: title.trim() === "" ? null : title.trim(),
      body: body.body,
      hashtagIds: (hashtags ?? []).map((hashtag) => hashtag.id).filter((hashtagId) => hashtagIds.includes(hashtagId)),
      imagePaths: pictures.images.map((image) => image.path),
      isAnonymous,
      nickname: isAnonymous && nickname.trim() !== "" ? nickname.trim() : null,
    });
  };

  return (
    <>
      <div className="flex flex-col gap-6">
        <div className={row}>
          <label htmlFor={`${id}-recipient`} className={rowLabel}>
            {copy.recipientLabel}
            {requiredStar}
          </label>
          <RecipientField
            id={`${id}-recipient`}
            label={copy.recipientLabel}
            placeholder={copy.recipientPlaceholder}
            requiredMessage={messages.validation.recipient_required}
            chosen={recipient}
            search={actions.searchSunners}
            onChoose={setRecipient}
          />
        </div>
        <div className={`${row} sm:items-start`}>
          <label htmlFor={`${id}-title`} className={`sm:mt-3.5 ${rowLabel}`}>
            {copy.titleLabel}
          </label>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <input
              id={`${id}-title`}
              type="text"
              value={title}
              maxLength={sendKudoLimits.titleMaxLength}
              autoComplete="off"
              placeholder={copy.titlePlaceholder}
              aria-describedby={`${id}-title-help`}
              onChange={(event) => setTitle(event.target.value.slice(0, sendKudoLimits.titleMaxLength))}
              className={composeInput}
            />
            <p id={`${id}-title-help`} className={`${composeFieldText} ${composeMuted}`}>
              <span className="block">{copy.titleHelpExample}</span>
              <span className="block">{copy.titleHelpNote}</span>
            </p>
          </div>
        </div>
        <BodyEditor copy={copy} linkMessages={messages.validation} search={actions.searchSunners} onChange={setBody} />
        <div role="group" aria-labelledby={`${id}-hashtags`} className={row}>
          <span id={`${id}-hashtags`} className={rowLabel}>
            {copy.hashtagLabel}
            {requiredStar}
          </span>
          {hashtags === null ? (
            <ComposeErrorMessage error="unexpected" messages={messages} />
          ) : (
            <HashtagPicker
              hashtags={hashtags}
              selectedIds={hashtagIds}
              labels={{
                add: copy.addHashtag,
                limit: copy.limitOfFive,
                list: copy.hashtagList,
                remove: (name) => fillTemplate(copy.removeHashtag, "name", name),
              }}
              onChange={setHashtagIds}
            />
          )}
        </div>
        <div role="group" aria-labelledby={`${id}-images`} className={row}>
          <span id={`${id}-images`} className={rowLabel}>
            {copy.imageLabel}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2" aria-busy={pictures.isUploading ? "true" : undefined}>
            <ImageThumbnailList
              images={pictures.images}
              labels={{
                add: copy.addImage,
                limit: copy.limitOfFive,
                thumbnail: (position) => fillTemplate(copy.thumbnail, "position", position),
                remove: (position) => fillTemplate(copy.removeImage, "position", position),
              }}
              onAddFiles={pictures.addFiles}
              onRemove={pictures.remove}
            />
            <ComposeErrorMessage error={pictures.error} messages={messages} />
          </div>
        </div>
        <AnonymousOption
          isAnonymous={isAnonymous}
          nickname={nickname}
          labels={{ anonymous: copy.anonymous, nickname: copy.nickname }}
          onAnonymousChange={setIsAnonymous}
          onNicknameChange={setNickname}
        />
      </div>
      <div className="flex flex-col gap-4">
        <ComposeErrorMessage error={sending.error} messages={messages} />
        <ComposeActions
          draft={{ receiverId: recipient?.id ?? null, bodyText: body.text, hashtagIds }}
          isSending={sending.isSending}
          isBlocked={pictures.isUploading}
          labels={{ cancel: copy.cancel, send: copy.send }}
          onCancel={onCancel}
          onSend={send}
        />
      </div>
    </>
  );
}
