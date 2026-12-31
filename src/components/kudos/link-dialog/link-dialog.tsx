import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import {
  addLinkSchema,
  type AddLinkInput,
  type AddLinkValidationCode,
} from "../../../features/kudos/rich-text/add-link-schema";
import { CloseIcon } from "../../shared/placeholder-icons";
import { LinkIcon } from "../compose/compose-icons";
import {
  composeCancelButton,
  composeErrorText,
  composeInput,
  composeLabelText,
  composeMask,
  composePanel,
  composePrimaryButton,
} from "../compose/compose-styles";
import { useDialogKeys } from "../compose/use-dialog-keys";

export type LinkDialogProps = {
  labels: { title: string; text: string; url: string; cancel: string; save: string };
  /** The message of each code of `addLinkSchema`, in the current language. */
  messages: Record<AddLinkValidationCode, string>;
  onCancel: () => void;
  onSave: (link: AddLinkInput) => void;
};

type FieldName = keyof AddLinkInput;
type FieldErrors = Record<FieldName, AddLinkValidationCode | null>;

const fieldNames: readonly FieldName[] = ["text", "url"];
const isFieldName = (value: unknown): value is FieldName => value === "text" || value === "url";

function errorsOf(link: AddLinkInput): FieldErrors {
  const errors: FieldErrors = { text: null, url: null };
  const parsed = addLinkSchema.safeParse(link);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (isFieldName(field) && errors[field] === null) {
        errors[field] = issue.message as AddLinkValidationCode;
      }
    }
  }
  return errors;
}

export function LinkDialog({ labels, messages, onCancel, onSave }: LinkDialogProps) {
  const [link, setLink] = useState<AddLinkInput>({ text: "", url: "" });
  const [errors, setErrors] = useState<FieldErrors>({ text: null, url: null });
  const panelRef = useRef<HTMLDivElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const id = useId();
  useDialogKeys(panelRef, onCancel);

  useEffect(() => {
    firstFieldRef.current?.focus();
  }, []);

  const save = (event: FormEvent) => {
    event.preventDefault();
    const found = errorsOf(link);
    setErrors(found);
    if (found.text === null && found.url === null) {
      onSave(link);
    }
  };

  return (
    <div className={`fixed inset-0 z-[60] flex items-start justify-center overflow-x-hidden overflow-y-auto p-4 ${composeMask}`}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        tabIndex={-1}
        className={`my-auto ${composePanel}`}
      >
        <h2 id={`${id}-title`} className="text-(length:--saa-type-24-size) leading-(--saa-type-24-line) sm:text-[32px] sm:leading-10">
          {labels.title}
        </h2>
        <form noValidate onSubmit={save} className="flex flex-col gap-8">
          {fieldNames.map((field) => {
            const error = errors[field];
            return (
              <div key={field} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                <label htmlFor={`${id}-${field}`} className={`shrink-0 sm:w-20 ${composeLabelText}`}>
                  {labels[field]}
                </label>
                <div className="relative min-w-0 flex-1">
                  <input
                    ref={field === "text" ? firstFieldRef : undefined}
                    id={`${id}-${field}`}
                    type="text"
                    inputMode={field === "url" ? "url" : undefined}
                    autoComplete="off"
                    value={link[field]}
                    aria-invalid={error === null ? undefined : "true"}
                    aria-describedby={error === null ? undefined : `${id}-${field}-error`}
                    onChange={(event) => setLink({ ...link, [field]: event.target.value })}
                    onBlur={() => setErrors({ ...errors, [field]: errorsOf(link)[field] })}
                    className={composeInput}
                  />
                  {error === null ? null : (
                    <p id={`${id}-${field}-error`} className={`absolute top-full left-0 mt-1 ${composeErrorText}`}>
                      {messages[error]}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
          <div className="flex items-stretch gap-4 sm:gap-6">
            <button type="button" onClick={onCancel} className={composeCancelButton}>
              {labels.cancel}
              <CloseIcon />
            </button>
            <button type="submit" className={composePrimaryButton}>
              {labels.save}
              <LinkIcon />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
