import type { KudoActionErrorCode, KudoActionResult } from "../../../features/kudos/kudo-action-result";
import type { KudoValidationCode } from "../../../features/kudos/kudo-validation-codes";
import type { AddLinkValidationCode } from "../../../features/kudos/rich-text/add-link-schema";
import type { SunnerHit } from "../../../features/sunners/search-sunners-query";

/** Every text of the compose modal in the current language. Templates hold `{name}` or `{position}`. */
export type ComposeCopy = {
  title: string;
  recipientLabel: string;
  recipientPlaceholder: string;
  titleLabel: string;
  titlePlaceholder: string;
  titleHelpExample: string;
  titleHelpNote: string;
  toolbar: string;
  bold: string;
  italic: string;
  strike: string;
  orderedList: string;
  link: string;
  quote: string;
  bodyLabel: string;
  bodyPlaceholder: string;
  mentionHint: string;
  mentionList: string;
  hashtagLabel: string;
  addHashtag: string;
  limitOfFive: string;
  hashtagList: string;
  removeHashtag: string;
  imageLabel: string;
  addImage: string;
  thumbnail: string;
  removeImage: string;
  anonymous: string;
  nickname: string;
  cancel: string;
  send: string;
  linkTitle: string;
  linkText: string;
  linkUrl: string;
  linkSave: string;
};

export const composeCopyKeys = [
  "title",
  "recipientLabel",
  "recipientPlaceholder",
  "titleLabel",
  "titlePlaceholder",
  "titleHelpExample",
  "titleHelpNote",
  "toolbar",
  "bold",
  "italic",
  "strike",
  "orderedList",
  "link",
  "quote",
  "bodyLabel",
  "bodyPlaceholder",
  "mentionHint",
  "mentionList",
  "hashtagLabel",
  "addHashtag",
  "limitOfFive",
  "hashtagList",
  "removeHashtag",
  "imageLabel",
  "addImage",
  "thumbnail",
  "removeImage",
  "anonymous",
  "nickname",
  "cancel",
  "send",
  "linkTitle",
  "linkText",
  "linkUrl",
  "linkSave",
] as const satisfies readonly (keyof ComposeCopy)[];

export type ComposeMessages = {
  validation: Record<KudoValidationCode | AddLinkValidationCode, string>;
  errors: Record<KudoActionErrorCode, string>;
};

/** The server actions of the modal. They arrive as props, so these files load no server code. */
export type ComposeActionHandlers = {
  searchSunners: (term: string) => Promise<KudoActionResult<SunnerHit[]>>;
  uploadImage: (formData: FormData) => Promise<KudoActionResult<{ path: string }>>;
  sendKudo: (input: unknown) => Promise<KudoActionResult<{ kudoId: string }>>;
};

export function fillTemplate(template: string, name: string, value: string | number): string {
  return template.replaceAll(`{${name}}`, String(value));
}
