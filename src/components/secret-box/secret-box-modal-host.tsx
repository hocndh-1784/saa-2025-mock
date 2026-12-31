import { getTranslations } from "next-intl/server";

import { SecretBoxModalMount } from "./secret-box-modal-mount";

/** The secret box modal of a page that has a gift button, with its texts read on the server. */
export async function SecretBoxModalHost({ boxesUnopened }: { boxesUnopened: number }) {
  const [t, errors] = await Promise.all([getTranslations("secretBox"), getTranslations("errors")]);

  return (
    <SecretBoxModalMount
      boxesUnopened={boxesUnopened}
      labels={{
        titleBefore: t("titleBefore"),
        titleAfter: t("titleAfter"),
        instructionBefore: t("instructionBefore"),
        instructionAfter: t("instructionAfter"),
        unopenedCount: t("unopenedCount"),
        box: t("box"),
        close: t("close"),
      }}
      messages={{
        notSignedIn: errors("not_signed_in"),
        profileRequired: errors("profile_required"),
        unexpected: errors("unexpected"),
      }}
    />
  );
}
