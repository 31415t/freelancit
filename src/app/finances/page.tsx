import { connection } from "next/server";

import { db } from "@/data";
import { todayInTimezone } from "@/domain/dates";
import { getLatestFxRates } from "@/features/finances/queries";
import {
  listMovements,
  listMovementProjects,
} from "@/features/payments/queries";
import { ExportButtons } from "@/features/exports/components/export-buttons";
import { getExportData } from "@/features/exports/queries";
import { FinanceWorkspace } from "@/features/finances/components/finance-workspace";
import {
  listRecurringOccurrences,
  listRecurringRules,
} from "@/features/finances/queries";

const sections = ["payments", "expenses", "recurrences"] as const;

export default async function FinancesPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  await connection();
  const { section } = await searchParams;
  const [
    movements,
    projects,
    exportData,
    fxRates,
    rules,
    occurrences,
    profile,
  ] = await Promise.all([
    listMovements(),
    listMovementProjects(),
    getExportData(),
    getLatestFxRates(),
    listRecurringRules(),
    listRecurringOccurrences(),
    db.auth.getCurrentUser(),
  ]);
  const selectedSection =
    sections.find((candidate) => candidate === section) ?? "payments";
  return (
    <main className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8">
      <h1 className="text-2xl font-semibold">Finances</h1>
      <div className="mt-6">
        <ExportButtons data={exportData} />
        <FinanceWorkspace
          section={selectedSection}
          movements={movements}
          expenses={exportData.expenses}
          projects={projects}
          rules={rules}
          occurrences={occurrences}
          fxRates={fxRates}
          baseCurrency={profile.baseCurrency}
          today={todayInTimezone(profile.timezone)}
        />
      </div>
    </main>
  );
}
