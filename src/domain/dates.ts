export function todayInTimezone(timezone: string, now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

export function daysUntilDate(date: string, today: string): number {
  const dateValue = Date.parse(`${date}T00:00:00.000Z`);
  const todayValue = Date.parse(`${today}T00:00:00.000Z`);
  return Math.round((dateValue - todayValue) / 86_400_000);
}
