"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import type { Project, WorkLog } from "@/data/repositories/types";
import { daysUntilDate } from "@/domain/dates";
import { sortProjectsByDueDate } from "@/domain/project-deadline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { validateDailyProgress } from "@/features/projects/actions";

interface TodayListProps {
  projects: Project[];
  workLogs: WorkLog[];
  today: string;
}

interface DayReport {
  date: string;
  workedCount: number;
  completedCount: number;
}

function savedSelections(workLogs: WorkLog[]): Map<string, Set<string>> {
  const selections = new Map<string, Set<string>>();
  for (const log of workLogs) {
    const projectIds = selections.get(log.workDate) ?? new Set<string>();
    projectIds.add(log.projectId);
    selections.set(log.workDate, projectIds);
  }
  return selections;
}

export function TodayList(props: TodayListProps) {
  const router = useRouter();
  const [report, setReport] = useState<DayReport | null>(null);

  if (report) {
    return (
      <DailyReport
        report={report}
        onReturn={() => {
          setReport(null);
          router.refresh();
        }}
      />
    );
  }

  return <TodayForm {...props} onValidated={setReport} />;
}

function DailyReport({
  report,
  onReturn,
}: {
  report: DayReport;
  onReturn: () => void;
}) {
  const dateLabel = new Intl.DateTimeFormat("fr-HT", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${report.date}T12:00:00.000Z`));

  return (
    <main
      className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8"
      role="status"
      aria-live="polite"
    >
      <header>
        <p className="text-sm text-muted">{dateLabel}</p>
        <h1 className="mt-1 text-2xl font-semibold">Journée validée</h1>
      </header>
      <section className="mt-6 grid gap-3 border border-border bg-surface p-4">
        {report.workedCount > 0 ? (
          <p>
            Travail effectué sur {report.workedCount}{" "}
            {report.workedCount === 1 ? "projet" : "projets"}.
          </p>
        ) : null}
        {report.completedCount > 0 ? (
          <p>
            {report.completedCount}{" "}
            {report.completedCount === 1 ? "projet marqué" : "projets marqués"}{" "}
            comme terminé{report.completedCount === 1 ? "" : "s"}.
          </p>
        ) : null}
      </section>
      <Button className="mt-6 w-full sm:w-auto" onClick={onReturn}>
        Retour à Aujourd&apos;hui
      </Button>
    </main>
  );
}

function TodayForm({
  projects,
  workLogs,
  today,
  onValidated,
}: TodayListProps & { onValidated: (report: DayReport) => void }) {
  const [workDate, setWorkDate] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [workedByDate, setWorkedByDate] = useState(() =>
    savedSelections(workLogs),
  );
  const [completedByDate, setCompletedByDate] = useState(
    () => new Map<string, Set<string>>(),
  );
  const persistedByDate = useMemo(() => savedSelections(workLogs), [workLogs]);
  const orderedProjects = useMemo(
    () => sortProjectsByDueDate(projects),
    [projects],
  );
  const workedIds =
    workedByDate.get(workDate) ??
    persistedByDate.get(workDate) ??
    new Set<string>();
  const completedIds = completedByDate.get(workDate) ?? new Set();

  function dueDateLabel(dueDate: string): string {
    const remaining = daysUntilDate(dueDate, today);
    if (remaining === 0) return "Aujourd'hui";
    if (remaining === 1) return "Dans 1 jour";
    if (remaining > 1) return `Dans ${remaining} jours`;
    if (remaining === -1) return "En retard de 1 jour";
    return `En retard de ${Math.abs(remaining)} jours`;
  }

  function toggleWorked(projectId: string) {
    setWorkedByDate((current) => {
      const next = new Map(current);
      const selected = new Set(
        current.get(workDate) ?? persistedByDate.get(workDate) ?? [],
      );
      if (selected.has(projectId)) {
        selected.delete(projectId);
      } else {
        selected.add(projectId);
      }
      next.set(workDate, selected);
      return next;
    });
  }

  function toggleCompleted(projectId: string) {
    const nextCompleted = new Set(completedIds);
    if (nextCompleted.has(projectId)) {
      nextCompleted.delete(projectId);
    } else {
      nextCompleted.add(projectId);
      const nextWorked = new Set(workedIds);
      nextWorked.add(projectId);
      setWorkedByDate((current) => new Map(current).set(workDate, nextWorked));
    }
    setCompletedByDate((current) =>
      new Map(current).set(workDate, nextCompleted),
    );
  }

  function submitDay() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await validateDailyProgress({
          workDate,
          workedProjectIds: [...new Set([...workedIds, ...completedIds])],
          completedProjectIds: [...completedIds],
        });
        onValidated({ date: workDate, ...result });
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible de valider la journée",
        );
      }
    });
  }

  return (
    <main className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted">Suivi quotidien</p>
          <h1 className="mt-1 text-2xl font-semibold">Aujourd&apos;hui</h1>
        </div>
        <label className="grid min-w-44 gap-1 text-sm font-medium">
          Date de travail
          <input
            type="date"
            className="border border-border bg-background px-3"
            value={workDate}
            disabled={isPending}
            onChange={(event) => setWorkDate(event.target.value)}
          />
        </label>
      </header>

      {error ? (
        <p className="mt-4 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {projects.length === 0 ? (
        <section className="mt-6 border border-border bg-surface p-6">
          <p className="text-sm text-muted">Aucun projet actif.</p>
          <Link
            href="/projets"
            className="mt-4 inline-flex min-h-11 items-center border border-border px-4 text-sm"
          >
            Voir les projets
          </Link>
        </section>
      ) : (
        <div className="mt-6 divide-y divide-border border-y border-border">
          {orderedProjects.map((project) => {
            const worked = workedIds.has(project.id);
            const completed = completedIds.has(project.id);
            return (
              <article
                key={project.id}
                className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_300px] sm:items-center"
              >
                <div className="min-w-0">
                  <Link
                    href={`/projets/${project.id}`}
                    className="block min-h-11 content-center font-medium"
                  >
                    {project.name}
                  </Link>
                  {project.dueDate ? (
                    <p className="mt-1 text-sm text-muted">
                      Échéance : {project.dueDate} ·{" "}
                      <span
                        className={
                          daysUntilDate(project.dueDate, today) < 0
                            ? "text-danger"
                            : undefined
                        }
                      >
                        {dueDateLabel(project.dueDate)}
                      </span>
                    </p>
                  ) : (
                    <p className="mt-1 text-sm text-muted">Sans échéance</p>
                  )}
                  {worked ? (
                    <Badge className="mt-2" tone="success">
                      Avancement sélectionné
                    </Badge>
                  ) : null}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant={worked ? "primary" : "secondary"}
                    aria-pressed={worked}
                    disabled={isPending || completed}
                    onClick={() => toggleWorked(project.id)}
                  >
                    Avancement
                  </Button>
                  <Button
                    variant={completed ? "primary" : "secondary"}
                    aria-pressed={completed}
                    disabled={isPending}
                    onClick={() => toggleCompleted(project.id)}
                  >
                    Marquer comme terminé
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {projects.length > 0 ? (
        <div className="sticky bottom-[64px] mt-6 border-t border-border bg-background py-3 lg:bottom-0">
          <Button className="w-full" disabled={isPending} onClick={submitDay}>
            {isPending ? "Validation…" : "Valider la journée"}
          </Button>
        </div>
      ) : null}
    </main>
  );
}
