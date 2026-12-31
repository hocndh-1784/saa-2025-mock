import { AuthError, createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import { resolveGoogleSignInUrl } from "./google-sign-in";

const appOrigin = "http://127.0.0.1:3100";
const consentUrl = "http://127.0.0.1:54321/auth/v1/authorize?provider=google";
const loginFailed = "/login?error=auth";

describe("resolveGoogleSignInUrl", () => {
  it("asks for Google with the fixed callback on the trusted origin and nothing else", async () => {
    const signInWithOAuth = vi.fn(async () => ({ data: { provider: "google" as const, url: consentUrl }, error: null }));

    const url = await resolveGoogleSignInUrl({ auth: { signInWithOAuth } }, appOrigin);

    expect(url).toBe(consentUrl);
    expect(signInWithOAuth).toHaveBeenCalledTimes(1);
    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: "http://127.0.0.1:3100/auth/callback" },
    });
  });

  it("returns the login error address when Supabase refuses", async () => {
    const signInWithOAuth = vi.fn(async () => ({
      data: { provider: "google" as const, url: null },
      error: new AuthError("provider is not enabled", 400),
    }));

    expect(await resolveGoogleSignInUrl({ auth: { signInWithOAuth } }, appOrigin)).toBe(loginFailed);
  });

  it("does not call the provider without a trusted origin", async () => {
    const signInWithOAuth = vi.fn(async () => ({ data: { provider: "google" as const, url: consentUrl }, error: null }));

    expect(await resolveGoogleSignInUrl({ auth: { signInWithOAuth } }, null)).toBe(loginFailed);
    expect(signInWithOAuth).not.toHaveBeenCalled();
  });

  // The address is built by the installed Supabase client without any network
  // call, so this proves what Supabase would be asked, not that Google answers.
  it("produces a Supabase authorize address that returns to the fixed callback", async () => {
    const supabase = createClient("http://127.0.0.1:54321", "not-a-real-key", {
      auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const url = new URL(await resolveGoogleSignInUrl(supabase, appOrigin));

    expect(`${url.origin}${url.pathname}`).toBe("http://127.0.0.1:54321/auth/v1/authorize");
    expect(url.searchParams.get("provider")).toBe("google");
    expect(url.searchParams.get("redirect_to")).toBe("http://127.0.0.1:3100/auth/callback");
  });
});
