export type RecurrenceCycle = "weekly" | "monthly" | "quarterly" | "yearly";

export function nextDueDate(dueDate: string, cycle: RecurrenceCycle): string {
  const date = new Date(`${dueDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Date d'échéance invalide");
  }

  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  if (cycle === "weekly") {
    date.setUTCDate(date.getUTCDate() + 7);
  } else if (cycle === "monthly") {
    date.setUTCMonth(month + 1);
  } else if (cycle === "quarterly") {
    date.setUTCMonth(month + 3);
  } else {
    date.setUTCFullYear(date.getUTCFullYear() + 1);
  }

  if (cycle !== "weekly" && date.getUTCDate() !== day) {
    date.setUTCDate(0);
  }

  return date.toISOString().slice(0, 10);
}
