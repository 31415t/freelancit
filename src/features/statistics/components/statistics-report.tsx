import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type {
  MonthlyStatistics,
  ProjectStatistics,
  StatisticsGroup,
  StatisticsReport,
} from "@/domain/statistics";

const statusLabels: Record<ProjectStatistics["status"], string> = {
  active: "Actif",
  paused: "En pause",
  completed: "Terminé",
  cancelled: "Annulé",
};

function formatCurrency(amount: string, currency: string): string {
  return new Intl.NumberFormat("fr-HT", {
    style: "currency",
    currency,
  }).format(Number(amount));
}

function formatMonth(month: string): string {
  return new Intl.DateTimeFormat("fr-HT", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T12:00:00.000Z`));
}

function ReportCard({
  label,
  amount,
  currency,
}: {
  label: string;
  amount: string;
  currency: string;
}) {
  return (
    <section className="border border-border bg-surface p-4">
      <h2 className="text-sm text-muted">{label}</h2>
      <p className="mt-2 text-xl font-semibold tabular-nums">
        {formatCurrency(amount, currency)}
      </p>
    </section>
  );
}

function GroupTable({
  title,
  sectionId,
  rows,
  currency,
}: {
  title: string;
  sectionId: string;
  rows: StatisticsGroup[];
  currency: string;
}) {
  return (
    <section id={sectionId} className="mt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 border border-border p-4 text-sm text-muted">
          Aucune donnée à afficher.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto border-y border-border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-surface text-muted">
              <tr>
                <th scope="col" className="px-3 py-3 font-medium">
                  Nom
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Gagné
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Dépenses
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Marge
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Jours travaillés
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row" className="px-3 py-3 font-medium">
                    {row.name}
                  </th>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatCurrency(row.earnedBase, currency)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatCurrency(row.expensesBase, currency)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatCurrency(row.marginBase, currency)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {row.workDays}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function MonthlyTable({
  rows,
  currency,
}: {
  rows: MonthlyStatistics[];
  currency: string;
}) {
  return (
    <section id="mois" className="mt-8">
      <h2 className="text-lg font-semibold">Par mois</h2>
      {rows.length === 0 ? (
        <p className="mt-3 border border-border p-4 text-sm text-muted">
          Aucune donnée à afficher.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto border-y border-border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-surface text-muted">
              <tr>
                <th scope="col" className="px-3 py-3 font-medium">
                  Mois
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Gagné
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Dépenses
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Marge
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.month}>
                  <th scope="row" className="px-3 py-3 font-medium capitalize">
                    {formatMonth(row.month)}
                  </th>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatCurrency(row.earnedBase, currency)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatCurrency(row.expensesBase, currency)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatCurrency(row.marginBase, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ProjectsTable({
  rows,
  currency,
}: {
  rows: ProjectStatistics[];
  currency: string;
}) {
  return (
    <section id="projets" className="mt-8">
      <h2 className="text-lg font-semibold">Par projet</h2>
      {rows.length === 0 ? (
        <p className="mt-3 border border-border p-4 text-sm text-muted">
          Aucun projet à afficher.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto border-y border-border">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-surface text-muted">
              <tr>
                <th scope="col" className="px-3 py-3 font-medium">
                  Projet
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Client
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Catégorie
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Statut
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Marge
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Jours
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  Marge / jour
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row" className="px-3 py-3 font-medium">
                    <Link
                      href={`/projets/${row.id}`}
                      className="hover:text-accent"
                    >
                      {row.name}
                    </Link>
                  </th>
                  <td className="px-3 py-3">{row.clientName}</td>
                  <td className="px-3 py-3">{row.categoryName}</td>
                  <td className="px-3 py-3">
                    <Badge
                      tone={row.status === "cancelled" ? "danger" : "neutral"}
                    >
                      {statusLabels[row.status]}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatCurrency(row.marginBase, currency)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {row.workDays}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {row.marginPerDayBase === null
                      ? "—"
                      : formatCurrency(row.marginPerDayBase, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function StatisticsReportView({ report }: { report: StatisticsReport }) {
  return (
    <main className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8">
      <header>
        <h1 className="text-2xl font-semibold">Statistiques</h1>
        <p className="mt-1 text-sm text-muted">
          Montants consolidés en {report.baseCurrency}
        </p>
      </header>

      <section
        aria-label="Résumé global"
        className="mt-6 grid gap-3 sm:grid-cols-3"
      >
        <ReportCard
          label="Gagné"
          amount={report.totalEarnedBase}
          currency={report.baseCurrency}
        />
        <ReportCard
          label="Dépenses"
          amount={report.totalExpensesBase}
          currency={report.baseCurrency}
        />
        <ReportCard
          label="Marge globale"
          amount={report.totalMarginBase}
          currency={report.baseCurrency}
        />
      </section>

      <nav
        aria-label="Sections des statistiques"
        className="mt-6 flex flex-wrap gap-2 border-b border-border pb-3 text-sm"
      >
        <a className="min-h-11 px-3 py-3 hover:bg-surface" href="#projets">
          Projets
        </a>
        <a className="min-h-11 px-3 py-3 hover:bg-surface" href="#categories">
          Catégories
        </a>
        <a className="min-h-11 px-3 py-3 hover:bg-surface" href="#clients">
          Clients
        </a>
        <a className="min-h-11 px-3 py-3 hover:bg-surface" href="#mois">
          Mois
        </a>
      </nav>

      <ProjectsTable rows={report.projects} currency={report.baseCurrency} />
      <GroupTable
        title="Par catégorie"
        sectionId="categories"
        rows={report.categories}
        currency={report.baseCurrency}
      />
      <GroupTable
        title="Par client"
        sectionId="clients"
        rows={report.clients}
        currency={report.baseCurrency}
      />
      <MonthlyTable rows={report.months} currency={report.baseCurrency} />
    </main>
  );
}
