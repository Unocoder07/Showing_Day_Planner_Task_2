export type TorontoNow = {
  date: string;
  hour: number;
};

export function getTorontoNow(instant = new Date()): TorontoNow {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);

  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  let hour = Number(value("hour"));
  if (!Number.isFinite(hour) || hour === 24) hour = 0;

  return {
    date: `${value("year")}-${value("month")}-${value("day")}`,
    hour,
  };
}

export function isSlotPast(date: string, endHour: number, now: TorontoNow): boolean {
  if (date < now.date) return true;
  if (date > now.date) return false;
  return now.hour >= endHour;
}

function torontoNoon(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1, 17, 0, 0));
}

export function formatDayLabel(isoDate: string): {
  weekday: string;
  monthDay: string;
  label: string;
} {
  const instant = torontoNoon(isoDate);
  const weekday = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    weekday: "short",
  }).format(instant);
  const monthDay = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    month: "short",
    day: "numeric",
  }).format(instant);

  return { weekday, monthDay, label: `${weekday}, ${monthDay}` };
}

export function formatTorontoClock(isoTimestamp: string): string {
  const instant = new Date(isoTimestamp);
  if (Number.isNaN(instant.getTime())) return "an unknown time";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(instant);
}
