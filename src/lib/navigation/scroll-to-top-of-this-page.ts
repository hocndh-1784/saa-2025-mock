import type { MouseEvent } from "react";

import { preferredScrollBehavior } from "./preferred-scroll-behavior";

const isPlainLeftClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** For a link to the page that is already open: it scrolls to the top instead of navigating. */
export function scrollToTopOfThisPage(event: MouseEvent<HTMLAnchorElement>): void {
  if (!isPlainLeftClick(event)) {
    return;
  }
  event.preventDefault();
  if (window.location.hash) {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }
  window.scrollTo({ top: 0, behavior: preferredScrollBehavior() });
}
