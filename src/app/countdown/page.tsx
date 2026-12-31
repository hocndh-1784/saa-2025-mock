import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { CountdownPageClient } from "@/components/countdown/countdown-page-client";

/** The one page a visitor sees while the prelaunch gate is locked. The proxy decides who gets here. */
export default async function CountdownPage() {
  const t = await getTranslations("countdown");

  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center px-4 py-24">
      <Image
        src="/placeholders/key-visual-homepage.svg"
        alt=""
        fill
        unoptimized
        className="-z-10 object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(18deg,#00101a_15.48%,rgba(0,18,29,0.46)_52.13%,rgba(0,19,32,0)_63.41%)]" />
      <CountdownPageClient title={t("title")} />
    </main>
  );
}
