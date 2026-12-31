import { getTranslations } from "next-intl/server";

import { kudoActionErrorCodes } from "@/features/kudos/kudo-action-result";
import { kudoValidationCodes } from "@/features/kudos/kudo-validation-codes";
import { getHashtags, type Hashtag } from "@/features/kudos/reference-list-queries";
import { addLinkValidationCodes } from "@/features/kudos/rich-text/add-link-schema";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";

import { composeCopyKeys, type ComposeCopy, type ComposeMessages } from "./compose-copy";
import { ComposeModalMount } from "./compose-modal-mount";

type RawMessages = { raw(key: string): unknown };

function textsOf<Key extends string>(group: RawMessages, keys: readonly Key[]): Record<Key, string> {
  return Object.fromEntries(keys.map((key) => [key, String(group.raw(key))])) as Record<Key, string>;
}

async function loadHashtags(): Promise<Hashtag[] | null> {
  try {
    const found = await getHashtags(await createSupabaseServerClient());
    return found.ok ? found.data : null;
  } catch {
    return null;
  }
}

/**
 * Loads what the compose modal shows, on the server: its texts in the current
 * language and the hashtags of the database. The modal itself is client code.
 */
export async function ComposeModalHost() {
  const [compose, validation, errors, hashtags] = await Promise.all([
    getTranslations("compose"),
    getTranslations("validation"),
    getTranslations("errors"),
    loadHashtags(),
  ]);
  const copy: ComposeCopy = textsOf(compose, composeCopyKeys);
  const messages: ComposeMessages = {
    validation: textsOf(validation, [...kudoValidationCodes, ...addLinkValidationCodes]),
    errors: textsOf(errors, kudoActionErrorCodes),
  };

  return <ComposeModalMount copy={copy} messages={messages} hashtags={hashtags} />;
}
