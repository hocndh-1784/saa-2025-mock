"use client";

import { useFormStatus } from "react-dom";

import { SignInProviderIcon } from "../shared/placeholder-icons";
import { loginButtonLabel, loginButtonStyle } from "./login-button-face";

/**
 * The submit button of the sign-in form. While the form is being sent it is
 * disabled and marked busy, so a second click cannot start a second sign-in.
 */
export function LoginButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={loginButtonStyle}>
      {loginButtonLabel}
      <SignInProviderIcon />
    </button>
  );
}
