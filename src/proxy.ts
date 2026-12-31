import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { loadCurrentProfile } from "./features/auth/load-current-profile";
import { decideRouteAccess } from "./features/auth/route-access-rules";
import { resolveTrustedAppOrigin } from "./features/auth/trusted-app-origin";
import {
  decidePrelaunchAccess,
  eventStartPath,
  isPrelaunchLocked,
  readPrelaunchSettings,
} from "./features/prelaunch/prelaunch-gate";
import { parsePublicEnv } from "./lib/env/public-env";
import { createSessionCookieCarrier } from "./lib/supabase/refresh-session";
import { sessionCookieOptions } from "./lib/supabase/session-cookie-options";

/**
 * Runs before every page, action and route handler, in this order: the Host
 * check, the prelaunch gate, then the Supabase session refresh and the route
 * access rules. While the site is locked, and for the public event start, no
 * Supabase client is created, so no session is read, refreshed or set.
 * "Signed in" means the auth server confirmed the user and that user has a
 * profile row.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const appOrigin = resolveTrustedAppOrigin(request.headers.get("host"));
  if (!appOrigin) {
    return new NextResponse("This local mock answers only on a loopback address.", { status: 400 });
  }

  const { pathname } = request.nextUrl;
  const session = createSessionCookieCarrier(request);

  const prelaunch = readPrelaunchSettings({
    PRELAUNCH_GATE_ENABLED: process.env.PRELAUNCH_GATE_ENABLED,
    EVENT_START_AT: process.env.EVENT_START_AT,
  });
  const isLocked = isPrelaunchLocked(new Date(), prelaunch.startsAt, prelaunch.enabled);
  const prelaunchDecision = decidePrelaunchAccess(pathname, isLocked);
  if (prelaunchDecision.kind === "redirect") {
    return session.redirectTo(new URL(prelaunchDecision.to, appOrigin));
  }
  if (isLocked || pathname === eventStartPath) {
    return session.continueRequest();
  }

  const publicEnv = parsePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  const supabase = createServerClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookieOptions: sessionCookieOptions,
    cookies: session.cookies,
  });

  const isSignedIn = (await loadCurrentProfile(supabase)) !== null;
  const decision = decideRouteAccess(pathname, isSignedIn);

  return decision.kind === "allow" ? session.continueRequest() : session.redirectTo(new URL(decision.to, appOrigin));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|placeholders/).*)"],
};
