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
    statut?: string;
    client?: string;
    categorie?: string;
  }>;
}) {
  const params = await searchParams;
  const validStatus = ["active", "paused", "completed", "cancelled"].includes(
    params.statut ?? "",
  )
    ? (params.statut as "active" | "paused" | "completed" | "cancelled")
    : undefined;
  const [projects, clients, categories, templates] = await Promise.all([
    listProjects(validStatus),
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
          initialStatus={params.statut ?? "all"}
          initialClient={params.client ?? ""}
          initialCategory={params.categorie ?? ""}
        />
      </div>
    </main>
  );
}
