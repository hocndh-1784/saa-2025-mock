/**
 * Every address the sign-in flow may send a visitor to. Redirects use these
 * constants and never a value taken from a request.
 */
export const homePath = "/";
export const loginPath = "/login";
export const loginFailedPath = "/login?error=auth";
export const demoProviderPath = "/auth/demo-provider";
export const callbackPath = "/auth/callback";

export type SignInOutcomePath = typeof homePath | typeof loginFailedPath;
