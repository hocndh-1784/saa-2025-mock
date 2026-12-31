import { kudoBodyLinkHrefMaxLength } from "./kudo-body-rules";
import { isStorableText } from "./storable-text";

const httpPrefix = /^https?:\/\//i;
const whitespace = /\s/;

function hasControlOrWhitespace(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x20 || (code >= 0x7f && code <= 0x9f)) {
      return true;
    }
  }
  return whitespace.test(value);
}

export function isSafeLinkHref(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > kudoBodyLinkHrefMaxLength) {
    return false;
  }
  if (hasControlOrWhitespace(value) || !isStorableText(value) || !httpPrefix.test(value)) {
    return false;
  }
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && url.username === "" && url.password === "";
  } catch {
    return false;
  }
}
