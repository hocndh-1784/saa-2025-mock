import { describe, expect, it } from "vitest";

import { decideRouteAccess } from "./route-access-rules";

const allow = { kind: "allow" };
const toLogin = { kind: "redirect", to: "/login" };
const toHome = { kind: "redirect", to: "/" };

describe("decideRouteAccess", () => {
  it.each(["/", "/awards", "/awards/top-talent", "/kudos", "/profile", "/anything-else"])(
    "sends a signed-out request for %s to /login",
    (pathname) => {
      expect(decideRouteAccess(pathname, false)).toEqual(toLogin);
    },
  );

  it.each(["/", "/awards", "/awards/top-talent", "/kudos", "/profile"])(
    "lets a signed-in request for %s through",
    (pathname) => {
      expect(decideRouteAccess(pathname, true)).toEqual(allow);
    },
  );

  it("shows /login to a signed-out visitor and sends a signed-in one to /", () => {
    expect(decideRouteAccess("/login", false)).toEqual(allow);
    expect(decideRouteAccess("/login", true)).toEqual(toHome);
  });

  it.each(["/auth/callback", "/auth/demo-provider"])(
    "lets a signed-out request reach the sign-in route %s",
    (pathname) => {
      expect(decideRouteAccess(pathname, false)).toEqual(allow);
    },
  );

  it("lets the callback through when a session already exists", () => {
    expect(decideRouteAccess("/auth/callback", true)).toEqual(allow);
  });

  it.each(["/placeholders/logo.svg", "/_next/static/chunks/main.js"])(
    "lets a signed-out request load the static file %s that the login page needs",
    (pathname) => {
      expect(decideRouteAccess(pathname, false)).toEqual(allow);
    },
  );

  it.each([
    "/loginx",
    "/login/extra",
    "/auth",
    "/auth/callbackx",
    "/auth/callback/extra",
    "/auth/demo-providerx",
    "/placeholdersx/logo.svg",
    "/_nextx/static",
  ])("treats the look-alike path %s as a protected page", (pathname) => {
    expect(decideRouteAccess(pathname, false)).toEqual(toLogin);
  });

  it.each(["//evil.test", "/\\evil.test", "/login?next=https://evil.test", "https://evil.test/login", ""])(
    "never builds a redirect target from the hostile path %s",
    (pathname) => {
      expect(decideRouteAccess(pathname, false)).toEqual(toLogin);
    },
  );
});
