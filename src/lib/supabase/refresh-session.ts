import type { CookieMethodsServer } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type RefreshedCookie = Parameters<NonNullable<CookieMethodsServer["setAll"]>>[0][number];

export type SessionCookieCarrier = {
  /** Cookie access for a Supabase server client bound to this request. */
  cookies: CookieMethodsServer;
  /** Lets the request through. Call it after the session has been checked. */
  continueRequest: () => NextResponse;
  redirectTo: (url: URL) => NextResponse;
};

/**
 * When Supabase rotates an expired session during a request, the new cookies
 * have to reach two places: the rest of this request, so pages read the new
 * session, and the browser, whatever response it gets. Both responses built
 * here carry the rotated cookies and the no-store headers Supabase asks for.
 */
export function createSessionCookieCarrier(request: NextRequest): SessionCookieCarrier {
  const refreshedCookies: RefreshedCookie[] = [];
  const cacheHeaders: Record<string, string> = {};

  function withRefreshedSession(response: NextResponse): NextResponse {
    for (const { name, value, options } of refreshedCookies) {
      response.cookies.set(name, value, options);
    }
    for (const [name, value] of Object.entries(cacheHeaders)) {
      response.headers.set(name, value);
    }
    return response;
  }

  return {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const cookie of cookiesToSet) {
          request.cookies.set(cookie.name, cookie.value);
          refreshedCookies.push(cookie);
        }
        Object.assign(cacheHeaders, headers);
      },
    },
    continueRequest: () => withRefreshedSession(NextResponse.next({ request })),
    redirectTo: (url) => {
      // The redirect depends on who is asking, so no cache may reuse it.
      const response = NextResponse.redirect(url);
      response.headers.set("Cache-Control", "no-store");
      return withRefreshedSession(response);
    },
  };
}
