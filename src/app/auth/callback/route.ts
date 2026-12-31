import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { completeSignIn } from "@/features/auth/complete-sign-in";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";

/**
 * Where the sign-in provider sends the visitor back. The only query value
 * read is the one-time `code`. The destination is decided by
 * `completeSignIn`, so `next`, `redirect` and any other parameter are ignored.
 */
export async function GET(request: NextRequest): Promise<never> {
  const supabase = await createSupabaseServerClient();

  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    await supabase.auth.exchangeCodeForSession(code);
  }

  redirect(await completeSignIn(supabase));
}
