"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";

import type {
  Project,
  ProjectStatus,
  WorkLog,
} from "@/data/repositories/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { setProjectStatus, toggleWorkLog } from "@/features/projects/actions";

interface TodayListProps {
  projects: Project[];
  workLogs: WorkLog[];
}

export function TodayList({ projects, workLogs }: TodayListProps) {
  const [workDate, setWorkDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [workedIds, setWorkedIds] = useOptimistic(
    new Set(
      workLogs
        .filter((log) => log.workDate === workDate)
        .map((log) => log.projectId),
    ),
  );

  function toggle(projectId: string, worked: boolean) {
    setWorkedIds((current) => {
      const next = new Set(current);
      if (worked) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
    startTransition(async () => {
      try {
        await toggleWorkLog(projectId, workDate, !worked);
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible d'enregistrer la journée",
        );
      }
    });
  }

  async function changeStatus(projectId: string, status: ProjectStatus) {
    setError(null);
    startTransition(async () => {
      try {
        await setProjectStatus(projectId, status, workDate);
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible de changer le statut",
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
          Date
          <input
            type="date"
            className="border border-border bg-background px-3"
            value={workDate}
            onChange={(event) => setWorkDate(event.target.value)}
          />
        </label>
      </header>

      {error ? <p className="mt-4 text-sm text-danger">{error}</p> : null}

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
          {projects.map((project) => {
            const worked = workedIds.has(project.id);
            return (
              <article
                key={project.id}
                className="grid min-h-20 gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_220px]"
              >
                <label className="flex min-h-11 items-center gap-3">
                  <input
                    type="checkbox"
                    checked={worked}
                    disabled={isPending}
                    onChange={() => toggle(project.id, worked)}
                    className="size-5"
                  />
                  <span className="min-w-0">
                    <Link
                      href={`/projets/${project.id}`}
                      className="block font-medium"
                    >
                      {project.name}
                    </Link>
                    {project.dueDate ? (
                      <span className="mt-1 block text-sm text-muted">
                        Échéance : {project.dueDate}
                      </span>
                    ) : null}
                  </span>
                </label>
                <div className="flex items-center gap-2">
                  <Badge tone={worked ? "success" : "neutral"}>
                    {worked ? "Travaillé" : "À valider"}
                  </Badge>
                  <select
                    className="min-w-32 flex-1 border border-border bg-background px-3"
                    value={project.status}
                    disabled={isPending}
                    aria-label={`Statut de ${project.name}`}
                    onChange={(event) =>
                      void changeStatus(
                        project.id,
                        event.target.value as ProjectStatus,
                      )
                    }
                  >
                    <option value="active">Actif</option>
                    <option value="paused">En pause</option>
                    <option value="completed">Terminé</option>
                    <option value="cancelled">Annulé</option>
                  </select>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {projects.length > 0 ? (
        <div className="sticky bottom-[64px] mt-6 border-t border-border bg-background py-3 lg:bottom-0">
          <Button
            className="w-full"
            disabled={isPending}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                try {
                  await Promise.all(
                    projects
                      .filter((project) => workedIds.has(project.id))
                      .map((project) =>
                        toggleWorkLog(project.id, workDate, true),
                      ),
                  );
                } catch (caught) {
                  setError(
                    caught instanceof Error
                      ? caught.message
                      : "Impossible de valider la journée",
                  );
                }
              });
            }}
          >
            Valider la journée
          </Button>
        </div>
      ) : null}
    </main>
  );
}
