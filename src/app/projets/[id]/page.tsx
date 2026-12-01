import { notFound } from "next/navigation";

import { getProject } from "@/features/projects/queries";
import { listProjectClients } from "@/features/projects/queries";
import {
  listProjectExpenses,
  listProjectPayments,
  listProjectWorkLogs,
} from "@/features/projects/queries";
import { ProjectDetail } from "@/features/projects/components/project-detail";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  const [clients, payments, expenses, workLogs] = await Promise.all([
    listProjectClients(),
    listProjectPayments(id),
    listProjectExpenses(id),
    listProjectWorkLogs(id),
  ]);
  const client = clients.find((item) => item.id === project.clientId) ?? null;

  return (
    <ProjectDetail
      project={project}
      client={client}
      payments={payments}
      expenses={expenses}
      workLogs={workLogs}
    />
  );
}
