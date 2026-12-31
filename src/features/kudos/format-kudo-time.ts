const kudoTimeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Ho_Chi_Minh",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatKudoTime(date: Date): string {
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const parts = kudoTimeFormat.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((entry) => entry.type === type)?.value ?? "";
  return `${part("hour")}:${part("minute")} - ${part("month")}/${part("day")}/${part("year")}`;
}
