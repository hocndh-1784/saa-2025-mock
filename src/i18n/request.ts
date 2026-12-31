import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import { localeCookieName, parseLocaleCookie } from "@/lib/locale/locale-cookie";

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const locale = parseLocaleCookie(cookieStore.get(localeCookieName)?.value);

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
