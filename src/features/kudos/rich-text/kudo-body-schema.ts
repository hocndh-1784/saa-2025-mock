import { z } from "zod";

import type { KudoBodyJson } from "./kudo-body-rules";
import { parseKudoBody } from "./parse-kudo-body";

export {
  kudoBodyLinkHrefMaxLength,
  kudoBodyMarkTypes,
  kudoBodyMaxDepth,
  kudoBodyMaxNodes,
  kudoBodyMaxSerializedBytes,
  kudoBodyMentionLabelMaxLength,
  kudoBodyNodeTypes,
  type KudoBodyJson,
} from "./kudo-body-rules";

// A property read on a hostile object can throw, and zod does not catch inside a transform.
function parseOrNull(value: unknown): KudoBodyJson | null {
  try {
    return parseKudoBody(value);
  } catch {
    return null;
  }
}

export const kudoBodySchema = z.unknown().transform((value, ctx): KudoBodyJson => {
  const body = parseOrNull(value);
  if (body === null) {
    ctx.addIssue("body_not_allowed");
    return z.NEVER;
  }
  return body;
});
