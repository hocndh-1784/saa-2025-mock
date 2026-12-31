export type Countdown = {
  days: string;
  hours: string;
  minutes: string;
  isOver: boolean;
};

const minuteMs = 60_000;
const minutesPerHour = 60;
const minutesPerDay = 24 * minutesPerHour;

const twoDigits = (value: number) => String(value).padStart(2, "0");

/**
 * Time left until the start, as parts padded to two digits. A started minute
 * is dropped, and a missing start counts as already over.
 */
export function computeCountdown(now: Date, startsAt: Date | null): Countdown {
  const remainingMs = startsAt ? startsAt.getTime() - now.getTime() : 0;
  if (remainingMs <= 0) {
    return { days: "00", hours: "00", minutes: "00", isOver: true };
  }

  const totalMinutes = Math.floor(remainingMs / minuteMs);
  return {
    days: twoDigits(Math.floor(totalMinutes / minutesPerDay)),
    hours: twoDigits(Math.floor((totalMinutes % minutesPerDay) / minutesPerHour)),
    minutes: twoDigits(totalMinutes % minutesPerHour),
    isOver: false,
  };
}
