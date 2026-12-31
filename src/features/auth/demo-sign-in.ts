import { isDemoAccountEmail } from "./demo-accounts";

export type DemoSignInAttempt = {
  isProviderEnabled: boolean;
  /** The shared password of the synthetic accounts, read on the server. */
  password: string | undefined;
  /** Resolves to true when a session was created. */
  signIn: (credentials: { email: string; password: string }) => Promise<boolean>;
};

/**
 * Signs one seeded synthetic account in. The browser sends only the chosen
 * address. "Cancel" and "Simulate failure" send a value that is no seeded
 * address and are refused here like any other unknown choice.
 */
export async function attemptDemoSignIn(attempt: DemoSignInAttempt, chosenAccount: unknown): Promise<boolean> {
  const { isProviderEnabled, password, signIn } = attempt;
  if (!isProviderEnabled || !password || typeof chosenAccount !== "string" || !isDemoAccountEmail(chosenAccount)) {
    return false;
  }
  return signIn({ email: chosenAccount, password });
}
