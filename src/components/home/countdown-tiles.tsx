"use client";

import { useCallback, useSyncExternalStore } from "react";

import { computeCountdown } from "../../lib/event/countdown-math";

export type CountdownTilesProps = {
  /** The event start. `null` means no start is configured, which counts as already started. */
  startsAt: Date | null;
};

const tickMs = 1000;
const labels = ["DAYS", "HOURS", "MINUTES"] as const;

/** The countdown as one string, so two reads within the same minute compare as equal. */
function readCountdown(startTime: number | null): string {
  const { days, hours, minutes, isOver } = computeCountdown(new Date(), startTime === null ? null : new Date(startTime));
  return [days, hours, minutes, isOver ? "over" : "running"].join(" ");
}

/**
 * Time left until the event as three two-digit tiles. The clock is read
 * through `useSyncExternalStore`: the timer runs only before the start and
 * stops by itself once the start has passed.
 */
export function CountdownTiles({ startsAt }: CountdownTilesProps) {
  const startTime = startsAt?.getTime() ?? null;

  const subscribe = useCallback(
    (onTick: () => void) => {
      if (startTime === null || startTime <= Date.now()) {
        return () => {};
      }
      const timer = setInterval(() => {
        onTick();
        if (startTime <= Date.now()) {
          clearInterval(timer);
        }
      }, tickMs);
      return () => clearInterval(timer);
    },
    [startTime],
  );
  const getCountdown = useCallback(() => readCountdown(startTime), [startTime]);

  const [days, hours, minutes, state] = useSyncExternalStore(subscribe, getCountdown, getCountdown).split(" ");
  const values = [days, hours, minutes];

  return (
    <div className="flex flex-col gap-4">
      {state === "running" ? (
        <p className="text-(length:--saa-type-24-size) leading-(--saa-type-24-line)">Coming soon</p>
      ) : null}
      <div role="timer" className="flex flex-wrap items-start gap-x-4 gap-y-4 sm:gap-x-10">
        {labels.map((label, index) => (
          <div key={label} className="flex flex-col gap-3.5">
            <div className="flex gap-2 sm:gap-3.5">
              {values[index].split("").map((digit, position) => (
                <span
                  key={position}
                  // The server and the browser may read the clock a minute apart.
                  suppressHydrationWarning
                  className="flex h-16 w-10 items-center justify-center rounded-(--saa-radius-8) border-[0.5px] border-(--saa-color-text-primary-1)/50 bg-(image:--saa-gradient-countdown-tile) font-mono text-(length:--saa-type-36-size) font-normal tabular-nums backdrop-blur-lg sm:h-[82px] sm:w-[51px] sm:text-(length:--saa-type-49-size)"
                >
                  {digit}
                </span>
              ))}
            </div>
            <span className="text-(length:--saa-type-16-size) leading-(--saa-type-16-line) sm:text-(length:--saa-type-24-size) sm:leading-(--saa-type-24-line)">
              {label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
