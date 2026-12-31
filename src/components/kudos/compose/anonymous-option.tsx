import { useId } from "react";

import { sendKudoLimits } from "../../../features/kudos/send-kudo-schema";
import { composeFieldText, composeFocusRing, composeInput, composeLabelText, composeMuted } from "./compose-styles";

export type AnonymousOptionProps = {
  isAnonymous: boolean;
  nickname: string;
  /** `anonymous` is "Gửi lời cám ơn và ghi nhận ẩn danh"; `nickname` names the field the option reveals. */
  labels: { anonymous: string; nickname: string };
  onAnonymousChange: (isAnonymous: boolean) => void;
  onNicknameChange: (nickname: string) => void;
};

export function AnonymousOption({
  isAnonymous,
  nickname,
  labels,
  onAnonymousChange,
  onNicknameChange,
}: AnonymousOptionProps) {
  const nicknameId = useId();

  return (
    <div className="flex flex-col gap-4">
      <label className={`flex items-center gap-4 ${composeLabelText} ${composeMuted}`}>
        <input
          type="checkbox"
          checked={isAnonymous}
          onChange={(event) => onAnonymousChange(event.target.checked)}
          className={`size-6 shrink-0 rounded-(--saa-radius-4) border border-(--saa-color-text-secondary-2) bg-white accent-(--saa-color-button-primary-text) ${composeFocusRing}`}
        />
        <span className="min-w-0">{labels.anonymous}</span>
      </label>
      {isAnonymous ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={nicknameId} className={composeFieldText}>
            {labels.nickname}
          </label>
          <input
            id={nicknameId}
            type="text"
            value={nickname}
            maxLength={sendKudoLimits.nicknameMaxLength}
            autoComplete="off"
            onChange={(event) => onNicknameChange(event.target.value.slice(0, sendKudoLimits.nicknameMaxLength))}
            className={composeInput}
          />
        </div>
      ) : null}
    </div>
  );
}
