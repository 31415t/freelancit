import {
  listProjectCategories,
  listProjectClients,
  listProjects,
  listProjectTemplates,
} from "@/features/projects/queries";
import { ProjectList } from "@/features/projects/components/project-list";

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{
    statut?: string | string[];
    client?: string;
    categorie?: string;
  }>;
}) {
  const params = await searchParams;
  const statuses = Array.isArray(params.statut)
    ? params.statut
    : params.statut
      ? [params.statut]
      : [];
  const validStatuses = statuses.filter((status) =>
    ["active", "paused", "completed", "cancelled"].includes(status),
  ) as ("active" | "paused" | "completed" | "cancelled")[];
  const [projects, clients, categories, templates] = await Promise.all([
    listProjects(),
    listProjectClients(),
    listProjectCategories(),
    listProjectTemplates(),
  ]);

  return (
    <main className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8">
      <h1 className="text-2xl font-semibold">Projets</h1>
      <div className="mt-6">
        <ProjectList
          initialProjects={projects}
          clients={clients}
          categories={categories}
          templates={templates}
          initialStatuses={validStatuses}
          initialClient={params.client ?? ""}
          initialCategory={params.categorie ?? ""}
        />
      </div>
    </main>
  );
}
