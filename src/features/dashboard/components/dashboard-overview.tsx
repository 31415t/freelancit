import Link from "next/link";
import type { ReactNode } from "react";

import type { DashboardMetrics, CurrencyTotal } from "@/domain/dashboard";
import type { Project } from "@/data/repositories/types";
import { Badge } from "@/components/ui/badge";

function formatCurrency(amount: string, currency: string): string {
  return new Intl.NumberFormat("fr-HT", {
    style: "currency",
    currency,
  }).format(Number(amount));
}

function formatDate(date: string): string {
  return new Intl.DateTimeFormat("fr-HT", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00.000Z`));
}

function CurrencyTotals({
  totals,
  emptyCurrency,
}: {
  totals: CurrencyTotal[];
  emptyCurrency: string;
}) {
  if (totals.length === 0) {
    return <span>{formatCurrency("0.00", emptyCurrency)}</span>;
  }
  return (
    <span className="grid gap-1 text-right">
      {totals.map((total) => (
        <span key={total.currency}>
          {formatCurrency(total.amount, total.currency)}
        </span>
      ))}
    </span>
  );
}

function DueProjectList({
  title,
  projects,
  emptyMessage,
  tone,
}: {
  title: string;
  projects: Project[];
  emptyMessage: string;
  tone: "danger" | "warning";
}) {
  return (
    <section className="border border-border bg-surface">
      <header className="flex items-center justify-between gap-3 border-b border-border p-4">
        <h2 className="font-medium">{title}</h2>
        <Badge tone={tone}>{projects.length}</Badge>
      </header>
      {projects.length === 0 ? (
        <p className="p-4 text-sm text-muted">{emptyMessage}</p>
      ) : (
        <ul className="divide-y divide-border">
          {projects.map((project) => (
            <li key={project.id}>
              <Link
                href={`/projets/${project.id}`}
                className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 hover:bg-background"
              >
                <span className="min-w-0 truncate font-medium">
                  {project.name}
                </span>
                <span className="shrink-0 text-sm text-muted">
                  {project.dueDate ? formatDate(project.dueDate) : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function DashboardOverview({ metrics }: { metrics: DashboardMetrics }) {
  const monthLabel = new Intl.DateTimeFormat("fr-HT", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${metrics.month}-01T12:00:00.000Z`));

  return (
    <main className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Tableau de bord</h1>
          <p className="mt-1 text-sm capitalize text-muted">{monthLabel}</p>
        </div>
        <Link
          href="/aujourdhui"
          className="flex min-h-11 items-center border border-border px-3 text-sm hover:bg-surface"
        >
          Ouvrir Aujourd&apos;hui
        </Link>
      </header>

      <section
        aria-label="Résumé du mois"
        className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          label="Projets en cours"
          value={`${metrics.activeProjectCount + metrics.pausedProjectCount}`}
          detail={`${metrics.activeProjectCount} actifs · ${metrics.pausedProjectCount} en pause`}
        />
        <MetricCard
          label="Encaissé du mois"
          value={formatCurrency(metrics.collectedBase, metrics.baseCurrency)}
        />
        <MetricCard
          label="Gagné du mois"
          value={formatCurrency(metrics.earnedBase, metrics.baseCurrency)}
        />
        <MetricCard
          label="Marge du mois"
          value={formatCurrency(metrics.marginBase, metrics.baseCurrency)}
          detail={`Dépenses : ${formatCurrency(metrics.expensesBase, metrics.baseCurrency)}`}
        />
      </section>

      <section className="mt-3 grid gap-3 sm:grid-cols-2">
        <MetricCard
          label="À recevoir"
          value={
            <CurrencyTotals
              totals={metrics.outstandingByCurrency}
              emptyCurrency={metrics.baseCurrency}
            />
          }
        />
        <MetricCard
          label="Dû au client"
          value={
            <CurrencyTotals
              totals={metrics.dueToClientByCurrency}
              emptyCurrency={metrics.baseCurrency}
            />
          }
        />
      </section>

      <section className="mt-3 grid gap-3 sm:grid-cols-2">
        <Link
          href="/finances"
          className="flex min-h-16 items-center justify-between border border-border bg-surface p-4 hover:bg-background"
        >
          <span className="font-medium">Échéances récurrentes en attente</span>
          <Badge tone={metrics.pendingOccurrences > 0 ? "warning" : "neutral"}>
            {metrics.pendingOccurrences}
          </Badge>
        </Link>
        <Link
          href="/projets"
          className="flex min-h-16 items-center justify-between border border-border bg-surface p-4 hover:bg-background"
        >
          <span className="font-medium">Projets en retard</span>
          <Badge
            tone={metrics.overdueProjects.length > 0 ? "danger" : "neutral"}
          >
            {metrics.overdueProjects.length}
          </Badge>
        </Link>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <DueProjectList
          title="Échéances en retard"
          projects={metrics.overdueProjects}
          emptyMessage="Aucune échéance en retard."
          tone="danger"
        />
        <DueProjectList
          title="Échéances dans les 7 jours"
          projects={metrics.upcomingProjects}
          emptyMessage="Aucune échéance proche."
          tone="warning"
        />
      </section>
    </main>
  );
}

function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: ReactNode;
  detail?: string;
}) {
  return (
    <section className="border border-border bg-surface p-4">
      <h2 className="text-sm text-muted">{label}</h2>
      <p className="mt-2 text-xl font-semibold tabular-nums">{value}</p>
      {detail ? <p className="mt-1 text-xs text-muted">{detail}</p> : null}
    </section>
  );
}
