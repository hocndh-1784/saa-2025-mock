import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { ComposeModalHost } from "@/components/kudos/compose/compose-modal-host";
import { RulesModalHost } from "@/components/rules/rules-modal-host";
import { AppFooter } from "@/components/shell/app-footer";
import { AppHeader } from "@/components/shell/app-header";
import { QuickActionsButton } from "@/components/shell/quick-actions-button";
import { TopOfPageOnArrival } from "@/components/shell/top-of-page-on-arrival";
import { requireCurrentProfile } from "@/features/auth/get-current-profile";
import { AppModalProvider } from "@/features/modals/app-modal-context";
import { parseLocaleCookie } from "@/lib/locale/locale-cookie";
import { ComingSoonProvider } from "@/lib/navigation/use-coming-soon";

export default async function SignedInLayout({ children }: Readonly<{ children: ReactNode }>) {
  const profile = await requireCurrentProfile();
  const [locale, common, shell] = await Promise.all([
    getLocale(),
    getTranslations("common"),
    getTranslations("shell"),
  ]);

  return (
    <ComingSoonProvider message={common("comingSoon")}>
      <AppModalProvider>
        <TopOfPageOnArrival />
        <div className="flex min-h-dvh flex-col">
          <AppHeader locale={parseLocaleCookie(locale)} profile={profile} />
          <main className="flex-1">{children}</main>
          <AppFooter />
        </div>
        <QuickActionsButton
          labels={{
            open: shell("quickActions"),
            rules: shell("rules"),
            writeKudos: shell("writeKudos"),
            close: shell("closeQuickActions"),
          }}
        />
        <ComposeModalHost />
        <RulesModalHost />
      </AppModalProvider>
    </ComingSoonProvider>
  );
}
