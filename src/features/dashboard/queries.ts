import { connection } from "next/server";

import { db } from "@/data";
import { dashboardMetrics } from "@/domain/dashboard";
import { todayInTimezone } from "@/domain/dates";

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
