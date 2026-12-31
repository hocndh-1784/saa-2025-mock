/**
 * The session cookies are read and written on the server only, so page
 * scripts get no access to them. A later phase that needs a Supabase client
 * in the browser has to revisit this.
 */
export const sessionCookieOptions = { httpOnly: true } as const;
