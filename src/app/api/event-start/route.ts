import { connection } from "next/server";

import { buildEventStartBody } from "@/features/prelaunch";

/**
 * Public by design: the countdown reads it before anyone can sign in. It takes
 * no parameter and reads nothing from the request, so every caller gets the
 * same two values.
 */
export async function GET(): Promise<Response> {
  // The handler reads nothing from the request, so this is what keeps Next.js from rendering it ahead of one.
  await connection();

  const body = buildEventStartBody({ EVENT_START_AT: process.env.EVENT_START_AT }, new Date());
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
