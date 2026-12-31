"use client";

import { useEffect, useRef } from "react";

export type FeedEndSentinelProps = {
  /** Called when the end of the list comes into view, and again for each new `onReach` while it stays there. */
  onReach: () => void;
};

const reachMargin = "0px 0px 240px 0px";

/** An empty line after the last card that reports when the visitor has scrolled to it. */
export function FeedEndSentinel({ onReach }: FeedEndSentinelProps) {
  const lineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const line = lineRef.current;
    if (!line) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onReach();
        }
      },
      { rootMargin: reachMargin },
    );
    observer.observe(line);
    return () => observer.disconnect();
  }, [onReach]);

  return <div ref={lineRef} aria-hidden="true" className="h-px w-full" />;
}
