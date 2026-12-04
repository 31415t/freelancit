import { connection } from "next/server";

import { db } from "@/data";
import type { ExportData } from "@/domain/exports";

export async function getExportData(): Promise<ExportData> {
  await connection();
  const [projects, clients, categories, payments, generalExpenses] =
    await Promise.all([
      db.projects.list(),
      db.clients.list(true),
      db.categories.list(true),
      db.payments.list(),
      db.expenses.listByProject(null),
    ]);

  const projectExpenses = await Promise.all(
    projects.map((project) => db.expenses.listByProject(project.id)),
  );

  return {
    projects,
    clients,
    categories,
    payments,
    expenses: [...generalExpenses, ...projectExpenses.flat()],
  };
}
