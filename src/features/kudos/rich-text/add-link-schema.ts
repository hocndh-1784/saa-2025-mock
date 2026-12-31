import { z } from "zod";

import { kudoBodyLinkHrefMaxLength } from "./kudo-body-rules";
import { isSafeLinkHref } from "./safe-link-href";

export const addLinkValidationCodes = [
  "link_text_required",
  "link_text_too_long",
  "link_url_required",
  "link_url_too_short",
  "link_url_too_long",
  "link_url_invalid",
] as const;

export type AddLinkValidationCode = (typeof addLinkValidationCodes)[number];

export type AddLinkInput = {
  text: string;
  url: string;
};

export const addLinkTextMaxLength = 100;
export const addLinkUrlMinLength = 5;
export const addLinkUrlMaxLength = kudoBodyLinkHrefMaxLength;

function textIssue(text: string): AddLinkValidationCode | null {
  if (text.trim() === "") {
    return "link_text_required";
  }
  return text.length > addLinkTextMaxLength ? "link_text_too_long" : null;
}

function urlIssue(url: string): AddLinkValidationCode | null {
  if (url === "") {
    return "link_url_required";
  }
  if (url.length < addLinkUrlMinLength) {
    return "link_url_too_short";
  }
  if (url.length > addLinkUrlMaxLength) {
    return "link_url_too_long";
  }
  return isSafeLinkHref(url) ? null : "link_url_invalid";
}

function fieldSchema(required: AddLinkValidationCode, findIssue: (value: string) => AddLinkValidationCode | null) {
  return z.string(required).superRefine((value, ctx) => {
    const code = findIssue(value);
    if (code !== null) {
      ctx.addIssue(code);
    }
  });
}

export const addLinkSchema = z.object({
  text: fieldSchema("link_text_required", textIssue),
  url: fieldSchema("link_url_required", urlIssue),
});
