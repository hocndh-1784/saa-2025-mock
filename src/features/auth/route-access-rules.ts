export type RouteAccessDecision =
  | { kind: "allow" }
  | { kind: "redirect"; to: "/login" | "/" };

const signInRoutes = new Set(["/auth/callback", "/auth/demo-provider"]);
const publicFilePrefixes = ["/placeholders/", "/_next/"];

/**
 * Every path is protected unless it is listed here. Redirect targets are the
 * two constants in the return type and are never derived from the path.
 */
export function decideRouteAccess(pathname: string, isSignedIn: boolean): RouteAccessDecision {
  const isOpenToEveryone =
    signInRoutes.has(pathname) || publicFilePrefixes.some((prefix) => pathname.startsWith(prefix));
  if (isOpenToEveryone) {
    return { kind: "allow" };
  }
  if (pathname === "/login") {
    return isSignedIn ? { kind: "redirect", to: "/" } : { kind: "allow" };
  }
  return isSignedIn ? { kind: "allow" } : { kind: "redirect", to: "/login" };
}
