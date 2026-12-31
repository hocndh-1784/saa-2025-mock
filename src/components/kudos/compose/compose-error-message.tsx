import type { KudoActionErrorCode } from "../../../features/kudos/kudo-action-result";
import type { KudoValidationCode } from "../../../features/kudos/kudo-validation-codes";
import { composeErrorText } from "./compose-styles";

export type ComposeErrorCode = KudoActionErrorCode | KudoValidationCode;

export type ComposeErrorMessageProps = {
  /** The `error` of a failed action result, or null when nothing failed. */
  error: ComposeErrorCode | null;
  /** The `validation` and `errors` groups of the message file in the current language. */
  messages: {
    validation: Record<KudoValidationCode, string>;
    errors: Record<KudoActionErrorCode, string>;
  };
};

function textOf(error: ComposeErrorCode, messages: ComposeErrorMessageProps["messages"]): string | null {
  const groups: Record<string, string>[] = [messages.validation, messages.errors];
  for (const group of groups) {
    if (Object.hasOwn(group, error)) {
      return group[error];
    }
  }
  return null;
}

export function ComposeErrorMessage({ error, messages }: ComposeErrorMessageProps) {
  const text = error === null ? null : textOf(error, messages);
  if (text === null) {
    return null;
  }
  return (
    <p role="alert" className={composeErrorText}>
      {text}
    </p>
  );
}
