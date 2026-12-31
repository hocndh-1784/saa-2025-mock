"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";

import { forgetAwaitedArrival, takeAwaitedArrival } from "../../lib/navigation/arrival-at-top-of-page";

/**
 * Opens a page that a route link led to at its top.
 *
 * Next.js 16.5.3 does this itself, except after a server action ran on an
 * address with a hash (the language menu on /awards#best-manager): the router
 * then keeps that hash as a pending scroll target, looks for it on the next
 * page, finds nothing and leaves the page where the previous one was scrolled.
 * History moves and addresses with a hash stay with Next.js and the browser.
 */
export function TopOfPageOnArrival() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    if (takeAwaitedArrival(pathname) && window.location.hash === "") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [pathname]);

  useEffect(() => {
    window.addEventListener("popstate", forgetAwaitedArrival);
    return () => window.removeEventListener("popstate", forgetAwaitedArrival);
  }, []);

  return null;
}
