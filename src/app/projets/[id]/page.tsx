import { notFound } from "next/navigation";

import { getProject } from "@/features/projects/queries";
import {
  getProjectClient,
  listProjectExpenses,
  listProjectPayments,
  listProjectStatusHistory,
  listProjectWorkLogs,
} from "@/features/projects/queries";
import { ProjectDetail } from "@/features/projects/components/project-detail";
import { db } from "@/data";
import { todayInTimezone } from "@/domain/dates";
import { getLatestFxRates } from "@/features/finances/queries";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  const [
    client,
    payments,
    expenses,
    workLogs,
    statusHistory,
    profile,
    fxRates,
  ] = await Promise.all([
    getProjectClient(project.clientId),
    listProjectPayments(id),
    listProjectExpenses(id),
    listProjectWorkLogs(id),
    listProjectStatusHistory(id),
    db.auth.getCurrentUser(),
    getLatestFxRates(),
  ]);

  return (
    <ProjectDetail
      project={project}
      client={client}
      payments={payments}
      expenses={expenses}
      workLogs={workLogs}
      statusHistory={statusHistory}
      today={todayInTimezone(profile.timezone)}
      fxRates={fxRates}
    />
  );
}
