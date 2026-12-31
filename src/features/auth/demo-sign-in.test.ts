import { describe, expect, it, vi } from "vitest";

import { attemptDemoSignIn, type DemoSignInAttempt } from "./demo-sign-in";

const seededEmail = "sunner-01@example.test";
const password = "a-test-only-password";

function openAttempt(overrides: Partial<DemoSignInAttempt> = {}) {
  const signIn = vi.fn(async () => true);
  return { signIn, attempt: { isProviderEnabled: true, password, signIn, ...overrides } };
}

describe("attemptDemoSignIn", () => {
  it("signs a seeded account in with the server-side password", async () => {
    const { attempt, signIn } = openAttempt();

    expect(await attemptDemoSignIn(attempt, seededEmail)).toBe(true);
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(signIn).toHaveBeenCalledWith({ email: seededEmail, password });
  });

  it("reports failure when Supabase rejects the sign-in", async () => {
    const { attempt } = openAttempt({ signIn: vi.fn(async () => false) });

    expect(await attemptDemoSignIn(attempt, seededEmail)).toBe(false);
  });

  it.each([
    ["the lock is closed", { isProviderEnabled: false }, seededEmail],
    ["the password is missing", { password: undefined }, seededEmail],
    ["the password is empty", { password: "" }, seededEmail],
  ])("never calls Supabase when %s", async (_label, overrides, choice) => {
    const { attempt, signIn } = openAttempt(overrides);

    expect(await attemptDemoSignIn(attempt, choice)).toBe(false);
    expect(signIn).not.toHaveBeenCalled();
  });

  it.each([
    ["Cancel", "cancel"],
    ["Simulate failure", "simulate-failure"],
    ["an address outside the seed", "someone@example.test"],
    ["a seeded address in another letter case", "Sunner-01@example.test"],
    ["a seeded address with a suffix", `${seededEmail}.evil.test`],
    ["an uploaded file instead of text", new File(["x"], seededEmail)],
    ["a missing field", null],
  ])("never calls Supabase for %s", async (_label, choice) => {
    const { attempt, signIn } = openAttempt();

    expect(await attemptDemoSignIn(attempt, choice)).toBe(false);
    expect(signIn).not.toHaveBeenCalled();
  });
});
