import { getLocale, getTranslations } from "next-intl/server";

import { LoginButton } from "@/components/login/login-button";
import { LoginIntro } from "@/components/login/login-intro";
import { LocaleSwitcher } from "@/components/shell/locale-switcher";
import { startSignIn } from "@/features/auth/start-sign-in-action";
import { parseLocaleCookie } from "@/lib/locale/locale-cookie";

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [t, locale, query] = await Promise.all([getTranslations("login"), getLocale(), searchParams]);

  return (
    <LoginIntro
      logoSrc="/placeholders/logo.svg"
      keyVisualSrc="/placeholders/key-visual-login.svg"
      copy={{ subtitle: t("subtitle"), tagline: t("tagline"), copyright: t("copyright") }}
      languageMenu={<LocaleSwitcher currentLocale={parseLocaleCookie(locale)} />}
      signIn={
        <form action={startSignIn}>
          <LoginButton />
        </form>
      }
      errorMessage={query.error === "auth" ? t("signInFailed") : undefined}
    />
  );
}
