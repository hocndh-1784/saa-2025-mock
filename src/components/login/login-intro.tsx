import Image from "next/image";
import type { ReactNode } from "react";

import { SignInProviderIcon } from "../shared/placeholder-icons";
import { loginButtonLabel, loginButtonStyle } from "./login-button-face";

export type LoginCopy = {
  subtitle: string;
  tagline: string;
  copyright: string;
};

const sourceCopy: LoginCopy = {
  subtitle: "Bắt đầu hành trình của bạn cùng SAA 2025.",
  tagline: "Đăng nhập để khám phá!",
  copyright: "Bản quyền thuộc về Sun* © 2025",
};

export type LoginIntroProps = {
  logoSrc: string;
  /** Decorative background picture. */
  keyVisualSrc?: string;
  /** Defaults to the Vietnamese strings of the spec. */
  copy?: LoginCopy;
  languageMenu?: ReactNode;
  /** The working sign-in form. Without it the screen shows a button that does nothing. */
  signIn?: ReactNode;
  errorMessage?: string;
};

export function LoginIntro({
  logoSrc,
  keyVisualSrc,
  copy = sourceCopy,
  languageMenu,
  signIn,
  errorMessage,
}: LoginIntroProps) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-(--saa-color-page-bg) font-bold text-(--saa-color-text-secondary-1)">
      {keyVisualSrc ? (
        <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
          <Image src={keyVisualSrc} alt="" fill unoptimized className="object-cover" />
          <div className="absolute inset-0 bg-(image:--saa-gradient-login-left)" />
          <div className="absolute inset-0 bg-(image:--saa-gradient-login-bottom)" />
        </div>
      ) : null}

      <header className="sticky top-0 z-40 flex h-(--saa-size-header-height) shrink-0 items-center justify-between bg-(--saa-color-header-bg-login) px-(--saa-space-page-gutter-fluid) py-(--saa-space-header-padding-y)">
        <Image src={logoSrc} alt="Sun* Annual Awards 2025" width={52} height={48} unoptimized />
        {languageMenu}
      </header>

      <main className="flex flex-1 flex-col gap-20 px-(--saa-space-page-gutter-fluid) py-(--saa-space-page-padding-y)">
        <h1 className="text-(length:--saa-type-28-size) leading-(--saa-type-28-line) text-(--saa-color-text-primary-1) md:text-(length:--saa-type-57-size) md:leading-(--saa-type-57-line) md:tracking-(--saa-type-57-tracking)">
          ROOT FURTHER
        </h1>
        <div className="flex flex-col items-start gap-6 pl-4">
          <div className="max-w-[480px] text-(length:--saa-type-20-size) leading-(--saa-type-20-line-login) tracking-(--saa-type-20-tracking-login)">
            <p>{copy.subtitle}</p>
            <p>{copy.tagline}</p>
          </div>
          {signIn ?? (
            <button type="button" className={loginButtonStyle}>
              {loginButtonLabel}
              <SignInProviderIcon />
            </button>
          )}
          {errorMessage ? (
            <p
              role="alert"
              className="text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-body)"
            >
              {errorMessage}
            </p>
          ) : null}
        </div>
      </main>

      <footer className="border-t border-(--saa-color-divider) px-(--saa-space-footer-padding-x-fluid) py-(--saa-space-footer-padding-y) text-center">
        <p className="text-(length:--saa-type-16-size) leading-(--saa-type-16-line)">{copy.copyright}</p>
      </footer>
    </div>
  );
}
