import { connection } from "next/server";

import { db } from "@/data";
import { dashboardMetrics } from "@/domain/dashboard";

function todayInTimezone(timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

export async function getDashboardMetrics() {
  await connection();
  const [profile, projects, payments, generalExpenses, pendingOccurrences] =
    await Promise.all([
      db.auth.getCurrentUser(),
      db.projects.list(),
      db.payments.list(),
      db.expenses.listByProject(null),
      db.recurring.listOccurrences("pending"),
    ]);

  const [projectExpenses, projectHistories] = await Promise.all([
    Promise.all(
      projects.map((project) => db.expenses.listByProject(project.id)),
    ),
    Promise.all(
      projects
        .filter((project) => project.status === "cancelled")
        .map((project) => db.statusHistory.listByProject(project.id)),
    ),
  ]);

  return dashboardMetrics({
    today: todayInTimezone(profile.timezone),
    baseCurrency: profile.baseCurrency,
    projects,
    payments,
    expenses: [...generalExpenses, ...projectExpenses.flat()],
    pendingOccurrences,
    statusHistory: projectHistories.flat(),
  });
}
