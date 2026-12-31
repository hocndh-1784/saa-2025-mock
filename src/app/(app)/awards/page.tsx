import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { AwardBlock } from "@/components/awards/award-block";
import { awardDetails, awardMenuLabel } from "@/components/awards/award-details";
import { AwardMenu } from "@/components/awards/award-menu";
import { AwardsSectionHeading } from "@/components/homepage/awards-section-heading";
import { KudosPromoBlock } from "@/components/shared/kudos-promo-block";
import { requireCurrentProfile } from "@/features/auth/get-current-profile";

export default async function AwardsPage() {
  await requireCurrentProfile();
  const t = await getTranslations("awards");
  const menuEntries = awardDetails.map((award) => ({ slug: award.slug, label: awardMenuLabel(award) }));

  return (
    <>
      <Image
        src="/placeholders/key-visual-awards.svg"
        alt={t("keyVisualAlt")}
        width={1440}
        height={547}
        unoptimized
        className="h-auto w-full"
      />
      <div className="relative -mt-[min(6.46vw,93px)] flex flex-col gap-(--saa-space-section-gap) px-(--saa-space-page-gutter-fluid) pb-(--saa-space-page-padding-y)">
        <div className="mx-auto flex w-full max-w-(--saa-size-content-width) flex-col gap-20">
          <AwardsSectionHeading caption={t("caption")} title={t("title")} headingLevel={1} />
          <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[var(--saa-size-award-menu-width)_minmax(0,853px)] lg:justify-between lg:gap-x-8">
            <AwardMenu entries={menuEntries} label={t("menuLabel")} />
            <div className="flex flex-col gap-20">
              {awardDetails.map((award, index) => (
                <AwardBlock key={award.slug} award={award} pictureOnRight={index % 2 === 1} />
              ))}
            </div>
          </div>
        </div>
        <KudosPromoBlock />
      </div>
    </>
  );
}
