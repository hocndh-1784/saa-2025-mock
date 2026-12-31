import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { createSessionCookieCarrier } from "./refresh-session";

const sessionCookie = "sb-127-auth-token";
const noStore = { "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0" };

function requestWithExpiredSession(): NextRequest {
  return new NextRequest("http://127.0.0.1:3100/awards", {
    headers: { cookie: `${sessionCookie}=expired; NEXT_LOCALE=en` },
  });
}

function rotateSession(request: NextRequest) {
  const carrier = createSessionCookieCarrier(request);
  carrier.cookies.setAll?.([{ name: sessionCookie, value: "rotated", options: { path: "/", httpOnly: true } }], noStore);
  return carrier;
}

describe("createSessionCookieCarrier", () => {
  it("reads the cookies of the request", () => {
    const carrier = createSessionCookieCarrier(requestWithExpiredSession());

    expect(carrier.cookies.getAll()).toEqual([
      { name: sessionCookie, value: "expired" },
      { name: "NEXT_LOCALE", value: "en" },
    ]);
  });

  it("sends a rotated session to the browser when the request continues", () => {
    const response = rotateSession(requestWithExpiredSession()).continueRequest();

    expect(response.cookies.get(sessionCookie)).toMatchObject({ value: "rotated", path: "/", httpOnly: true });
    expect(response.headers.get("cache-control")).toBe(noStore["Cache-Control"]);
  });

  it("hands the rotated session to the rest of the same request", () => {
    const request = requestWithExpiredSession();

    const response = rotateSession(request).continueRequest();

    expect(request.cookies.get(sessionCookie)?.value).toBe("rotated");
    expect(response.headers.get("x-middleware-request-cookie")).toContain(`${sessionCookie}=rotated`);
    expect(response.headers.get("x-middleware-request-cookie")).toContain("NEXT_LOCALE=en");
  });

  it("keeps the rotated session on a redirect", () => {
    const response = rotateSession(requestWithExpiredSession()).redirectTo(new URL("http://127.0.0.1:3100/login"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://127.0.0.1:3100/login");
    expect(response.cookies.get(sessionCookie)?.value).toBe("rotated");
    expect(response.headers.get("cache-control")).toBe(noStore["Cache-Control"]);
  });

  it("adds no cookie when nothing was rotated, and still forbids caching a redirect", () => {
    const carrier = createSessionCookieCarrier(requestWithExpiredSession());
    const continued = carrier.continueRequest();
    const redirected = carrier.redirectTo(new URL("http://127.0.0.1:3100/login"));

    expect(continued.cookies.getAll()).toEqual([]);
    expect(continued.headers.get("cache-control")).toBeNull();
    expect(redirected.cookies.getAll()).toEqual([]);
    expect(redirected.headers.get("cache-control")).toBe("no-store");
  });
});
