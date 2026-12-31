import { getTranslations } from "next-intl/server";

const paragraphStyle =
  "text-justify text-(length:--saa-type-16-size) leading-(--saa-type-16-line) md:text-(length:--saa-type-24-size) md:leading-(--saa-type-24-line)";

/** The text that explains the theme, as the frame writes it. Its decorative lettering is artwork that is not available. */
export async function RootFurtherStory() {
  const t = await getTranslations("home.story");

  return (
    <section className="mx-auto flex w-full max-w-(--saa-size-content-width) flex-col gap-8">
      <div className="flex flex-col">
        <p className={paragraphStyle}>{t("opening1")}</p>
        <p className={paragraphStyle}>{t("opening2")}</p>
        <p className={paragraphStyle}>{t("opening3")}</p>
      </div>
      <blockquote className="text-center text-(length:--saa-type-16-size) leading-(--saa-type-16-line) md:text-(length:--saa-type-20-size) md:leading-(--saa-type-20-line)">
        <p>{t("quote")}</p>
        <footer>{t("quoteSource")}</footer>
      </blockquote>
      <div className="flex flex-col">
        <p className={paragraphStyle}>{t("closing1")}</p>
        <p className={paragraphStyle}>{t("closing2")}</p>
      </div>
    </section>
  );
}
