"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import type { Project } from "@/data/repositories/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { decimal } from "@/domain/money";
import { setProjectStatus } from "@/features/projects/actions";

export function ProjectLifecycleControls({
  project,
  today,
  outstanding,
}: {
  project: Project;
  today: string;
  outstanding: string;
}) {
  const router = useRouter();
  const [completionOpen, setCompletionOpen] = useState(false);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [completedOn, setCompletedOn] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function setStatus(status: Project["status"], changedOn = today) {
    setError(null);
    startTransition(async () => {
      try {
        await setProjectStatus(project.id, status, changedOn);
        setCompletionOpen(false);
        setReopenOpen(false);
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible de modifier le statut du projet",
        );
      }
    });
  }

  return (
    <>
      {project.status === "active" || project.status === "paused" ? (
        <>
          <Button
            variant="secondary"
            disabled={isPending}
            onClick={() =>
              setStatus(project.status === "active" ? "paused" : "active")
            }
          >
            {project.status === "active" ? "Mettre en pause" : "Réactiver"}
          </Button>
          <Button
            disabled={isPending}
            onClick={() => {
              setCompletedOn(today);
              setError(null);
              setCompletionOpen(true);
            }}
          >
            Terminer
          </Button>
        </>
      ) : (
        <Button
          variant="secondary"
          disabled={isPending}
          onClick={() => {
            setError(null);
            setReopenOpen(true);
          }}
        >
          Réouvrir
        </Button>
      )}
      {error ? (
        <p role="alert" className="w-full text-sm text-danger">
          {error}
        </p>
      ) : null}
      <Sheet
        open={completionOpen}
        onOpenChange={setCompletionOpen}
        title="Terminer le projet"
      >
        <div className="mt-4 grid gap-4">
          <p className="text-sm text-muted">
            Le projet sera marqué comme livré à la date choisie.
          </p>
          <label className="grid gap-1 text-sm font-medium">
            Date de livraison
            <Input
              type="date"
              value={completedOn}
              max={today}
              onChange={(event) => setCompletedOn(event.target.value)}
            />
          </label>
          {decimal(outstanding).gt(0) ? (
            <p className="border border-warning bg-surface p-3 text-sm">
              Un solde de {outstanding} {project.currency} reste à recevoir.
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() => setCompletionOpen(false)}
            >
              Retour
            </Button>
            <Button
              disabled={isPending || !completedOn}
              className="flex-1"
              onClick={() => setStatus("completed", completedOn)}
            >
              Confirmer la livraison
            </Button>
          </div>
        </div>
      </Sheet>
      <Sheet
        open={reopenOpen}
        onOpenChange={setReopenOpen}
        title="Réouvrir le projet"
      >
        <div className="mt-4 grid gap-4">
          <p className="text-sm text-muted">
            Le projet repassera au statut Actif et sera inclus dans le suivi
            quotidien.
          </p>
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setReopenOpen(false)}>
              Retour
            </Button>
            <Button
              disabled={isPending}
              className="flex-1"
              onClick={() => setStatus("active")}
            >
              Confirmer la réouverture
            </Button>
          </div>
        </div>
      </Sheet>
    </>
  );
}
