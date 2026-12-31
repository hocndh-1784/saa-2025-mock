import { getTranslations } from "next-intl/server";

import { heroLevelKeys, rulesTextKeys, type RulesCopy } from "./rules-copy";
import { RulesModalMount } from "./rules-modal-mount";

/** Reads the texts of the rules panel on the server. The panel itself is client code. */
export async function RulesModalHost() {
  const t = await getTranslations("rules");
  const texts = Object.fromEntries(rulesTextKeys.map((key) => [key, t(key)])) as Record<
    (typeof rulesTextKeys)[number],
    string
  >;
  const copy: RulesCopy = {
    ...texts,
    heroLevels: heroLevelKeys.map((key) => ({
      name: t(`heroes.${key}.name`),
      condition: t(`heroes.${key}.condition`),
      description: t(`heroes.${key}.description`),
    })),
  };

  return <RulesModalMount copy={copy} />;
}
