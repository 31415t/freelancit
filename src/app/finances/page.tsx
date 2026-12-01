import {
  listMovements,
  listMovementProjects,
} from "@/features/payments/queries";
import { MovementList } from "@/features/payments/components/movement-list";
import { ExportButtons } from "@/features/exports/components/export-buttons";
import { getExportData } from "@/features/exports/queries";

export default async function FinancesPage() {
  const [movements, projects, exportData] = await Promise.all([
    listMovements(),
    listMovementProjects(),
    getExportData(),
  ]);
  return (
    <main className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8">
      <h1 className="text-2xl font-semibold">Finances</h1>
      <div className="mt-6">
        <ExportButtons data={exportData} />
        <MovementList initialMovements={movements} projects={projects} />
      </div>
    </main>
  );
}
