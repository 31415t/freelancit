import { connection } from "next/server";

import { db } from "@/data";
import { buildStatistics } from "@/domain/statistics";

export async function getStatisticsReport() {
  await connection();
  const [profile, projects, clients, categories, payments, generalExpenses] =
    await Promise.all([
      db.auth.getCurrentUser(),
      db.projects.list(),
      db.clients.list(true),
      db.categories.list(true),
      db.payments.list(),
      db.expenses.listByProject(null),
    ]);

  const [projectExpenses, projectWorkLogs, projectHistories] =
    await Promise.all([
      Promise.all(
        projects.map((project) => db.expenses.listByProject(project.id)),
      ),
      Promise.all(
        projects.map((project) => db.workLogs.listByProject(project.id)),
      ),
      Promise.all(
        projects
          .filter((project) => project.status === "cancelled")
          .map((project) => db.statusHistory.listByProject(project.id)),
      ),
    ]);

  return buildStatistics({
    baseCurrency: profile.baseCurrency,
    projects,
    clients,
    categories,
    payments,
    expenses: [...generalExpenses, ...projectExpenses.flat()],
    workLogs: projectWorkLogs.flat(),
    statusHistory: projectHistories.flat(),
  });
}
