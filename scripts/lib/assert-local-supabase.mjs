const allowedOrigins = new Set(["http://127.0.0.1:54321", "http://localhost:54321"]);

const refusal =
  "Refusing to use this Supabase URL: only the local stack at http://127.0.0.1:54321 or http://localhost:54321 is allowed.";

/**
 * @param {unknown} value
 * @returns {string} the accepted origin
 */
export function assertLocalSupabaseUrl(value) {
  if (typeof value !== "string") {
    throw new Error(refusal);
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(refusal);
  }

  const isExactLocalOrigin =
    allowedOrigins.has(url.origin) &&
    url.username === "" &&
    url.password === "" &&
    url.pathname === "/" &&
    url.search === "" &&
    url.hash === "";
  if (!isExactLocalOrigin) {
    throw new Error(refusal);
  }

  return url.origin;
}
