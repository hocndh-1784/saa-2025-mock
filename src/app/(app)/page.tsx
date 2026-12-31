import { getTranslations } from "next-intl/server";

import { awardDetails, awardImageSrc } from "@/components/awards/award-details";
import { HomeHero } from "@/components/home/home-hero";
import { RootFurtherStory } from "@/components/home/root-further-story";
import { AwardCardList, type AwardCard } from "@/components/homepage/award-card-list";
import { AwardsSectionHeading } from "@/components/homepage/awards-section-heading";
import { KudosPromoBlock } from "@/components/shared/kudos-promo-block";
import { requireCurrentProfile } from "@/features/auth/get-current-profile";
import { parseEventStart } from "@/lib/event/event-start";

export default async function HomePage() {
  await requireCurrentProfile();
  const t = await getTranslations("home");

  const awardCards: AwardCard[] = awardDetails.map((award) => {
    const descriptionKey = `cardDescriptions.${award.slug}`;
    return {
      title: award.name,
      imageSrc: awardImageSrc(award.slug),
      href: `/awards#${award.slug}`,
      description: t.has(descriptionKey) ? t(descriptionKey) : undefined,
    };
  });

  return (
    <>
      <HomeHero eventStartsAt={parseEventStart(process.env.EVENT_START_AT)} />
      <div className="flex flex-col gap-(--saa-space-section-gap) px-(--saa-space-page-gutter-fluid) pb-(--saa-space-page-padding-y)">
        <RootFurtherStory />
        <section className="mx-auto flex w-full max-w-(--saa-size-content-width-homepage) flex-col gap-20">
          <AwardsSectionHeading caption={t("awardsCaption")} title={t("awardsTitle")} />
          <AwardCardList awards={awardCards} detailLabel={t("cardDetail")} />
        </section>
        <KudosPromoBlock />
      </div>
    </>
  );
}
