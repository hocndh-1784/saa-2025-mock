import type { AwardSlug } from "../../lib/awards/award-catalog";

/** An award counts as the one in view once its top has passed this share of the window height. */
const activationLine = 0.4;
const pinReleaseFallbackMs = 1500;

export type AwardSelectionStore = {
  subscribe: (onChange: () => void) => () => void;
  getSelected: () => AwardSlug;
  /** Holds the selection on one award while the page scrolls to it. */
  pin: (slug: AwardSlug) => void;
};

/**
 * Which award the menu marks as selected. The address decides on arrival, a
 * click on a menu entry decides while the page scrolls there, and the scroll
 * position decides the rest of the time.
 */
export function createAwardSelectionStore(slugs: readonly AwardSlug[], awardAtTopOfPage: AwardSlug): AwardSelectionStore {
  const listeners = new Set<() => void>();
  let selected = awardAtTopOfPage;
  let isPinned = false;
  let pinTimer: ReturnType<typeof setTimeout> | undefined;

  const select = (slug: AwardSlug) => {
    if (slug === selected) {
      return;
    }
    selected = slug;
    listeners.forEach((notify) => notify());
  };

  const awardInAddress = () => slugs.find((slug) => `#${slug}` === window.location.hash);

  const awardInView = () => {
    const line = window.innerHeight * activationLine;
    let inView = awardAtTopOfPage;
    for (const slug of slugs) {
      const top = document.getElementById(slug)?.getBoundingClientRect().top;
      if (top !== undefined && top <= line) {
        inView = slug;
      }
    }
    return inView;
  };

  const followScroll = () => {
    if (!isPinned) {
      select(awardInView());
    }
  };

  const releasePin = () => {
    if (!isPinned) {
      return;
    }
    isPinned = false;
    clearTimeout(pinTimer);
    select(awardInView());
  };

  return {
    subscribe(onChange) {
      listeners.add(onChange);
      if (listeners.size === 1) {
        window.addEventListener("scroll", followScroll, { passive: true });
        window.addEventListener("scrollend", releasePin);
        select(awardInAddress() ?? awardInView());
      }
      return () => {
        listeners.delete(onChange);
        if (listeners.size === 0) {
          window.removeEventListener("scroll", followScroll);
          window.removeEventListener("scrollend", releasePin);
          clearTimeout(pinTimer);
          isPinned = false;
        }
      };
    },
    getSelected: () => selected,
    pin(slug) {
      isPinned = true;
      clearTimeout(pinTimer);
      pinTimer = setTimeout(releasePin, pinReleaseFallbackMs);
      select(slug);
    },
  };
}
