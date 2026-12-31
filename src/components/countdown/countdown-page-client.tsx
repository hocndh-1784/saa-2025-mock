"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { computeCountdown, type Countdown } from "../../lib/event/countdown-math";
import { readEventStart } from "./read-event-start";

export type CountdownPageClientProps = {
  /** The page title in the current language. */
  title: string;
};

const homepagePath = "/";
const tickMs = 1000;
const mostDaysShown = 99;
const nothingLeft: Countdown = { days: "00", hours: "00", minutes: "00", isOver: true };

function cappedDays(days: string): string {
  return Number(days) > mostDaysShown ? String(mostDaysShown) : days;
}

/**
 * The time left until the event, by the server's clock (screen 8PJQswPZmU).
 * At the start it goes to the homepage, where the server decides whether the
 * gate is open. Without a usable answer it shows 00 and stays.
 */
export function CountdownPageClient({ title }: CountdownPageClientProps) {
  const router = useRouter();
  const [left, setLeft] = useState<Countdown>(nothingLeft);

  useEffect(() => {
    let isRemoved = false;
    let timer: ReturnType<typeof setInterval> | undefined;

    void readEventStart().then((event) => {
      if (isRemoved || event === null) {
        return;
      }
      const tick = () => {
        const next = computeCountdown(new Date(Date.now() + event.clockOffsetMs), event.startsAt);
        setLeft(next);
        if (next.isOver) {
          clearInterval(timer);
          router.replace(homepagePath);
        }
      };
      timer = setInterval(tick, tickMs);
      tick();
    });

    return () => {
      isRemoved = true;
      clearInterval(timer);
    };
  }, [router]);

  const blocks = [
    { label: "DAYS", value: cappedDays(left.days) },
    { label: "HOURS", value: left.hours },
    { label: "MINUTES", value: left.minutes },
  ];

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <h1 className="text-(length:--saa-type-24-size) leading-(--saa-type-24-line) sm:text-(length:--saa-type-36-size) sm:leading-[48px]">
        {title}
      </h1>
      <div role="timer" className="flex flex-wrap items-start justify-center gap-x-4 gap-y-6 sm:gap-x-8 lg:gap-x-[60px]">
        {blocks.map(({ label, value }) => (
          <div key={label} className="flex flex-col items-start gap-3 sm:gap-[21px]">
            <div className="flex gap-2 sm:gap-[21px]">
              {value.split("").map((digit, position) => (
                <span
                  key={position}
                  className="relative isolate flex h-[62px] w-[39px] items-center justify-center font-mono text-(length:--saa-type-36-size) font-normal tabular-nums sm:h-[123px] sm:w-[77px] sm:text-[74px]"
                >
                  {/* Only the tile is half transparent on the frame, not its digit. */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-xl border-[0.75px] border-(--saa-color-text-primary-1) bg-[linear-gradient(180deg,#fff_0%,rgba(255,255,255,0.1)_100%)] opacity-50 backdrop-blur-[25px]"
                  />
                  {digit}
                </span>
              ))}
            </div>
            <span className="text-(length:--saa-type-16-size) leading-(--saa-type-16-line) sm:text-(length:--saa-type-36-size) sm:leading-[48px]">
              {label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
