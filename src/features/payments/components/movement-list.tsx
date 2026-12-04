"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import type { Payment, Project } from "@/data/repositories/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import {
  createMovement,
  removeMovement,
  updateMovement,
} from "@/features/payments/actions";
import {
  movementSchema,
  type MovementInput,
} from "@/features/payments/schemas";

const kindLabels = {
  payment: "Versement",
  refund: "Remboursement",
  discount: "Rabais",
};

export function MovementList({
  initialMovements,
  projects,
  fxRates,
  today,
}: {
  initialMovements: Payment[];
  projects: Project[];
  fxRates: Record<string, string>;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const form = useForm<MovementInput>({
    resolver: zodResolver(movementSchema),
    defaultValues: {
      projectId:
        projects.find((project) => project.status !== "cancelled")?.id ?? "",
      kind: "payment",
      amount: "",
      fxRate:
        fxRates[
          projects.find((project) => project.status !== "cancelled")
            ?.currency ?? "USD"
        ] ?? "1",
      occurredOn: today,
      note: "",
    },
  });

  const movements = useMemo(
    () =>
      filter === "all"
        ? initialMovements
        : initialMovements.filter((movement) => movement.kind === filter),
    [initialMovements, filter],
  );
  const projectField = form.register("projectId");
  function submit(input: MovementInput) {
    setError(null);
    startTransition(async () => {
      try {
        if (editingId) {
          await updateMovement(editingId, input);
        } else {
          await createMovement(input);
        }
        form.reset();
        setEditingId(null);
        setOpen(false);
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible d'enregistrer le mouvement",
        );
      }
    });
  }

  function startCreate() {
    setEditingId(null);
    setEditingProjectId(null);
    const defaultProject = projects.find(
      (project) => project.status !== "cancelled",
    );
    form.reset({
      projectId: defaultProject?.id ?? "",
      kind: "payment",
      amount: "",
      fxRate: fxRates[defaultProject?.currency ?? "USD"] ?? "1",
      occurredOn: today,
      note: "",
    });
    setOpen(true);
  }

  function startEdit(movement: Payment) {
    setEditingId(movement.id);
    setEditingProjectId(movement.projectId);
    form.reset({
      projectId: movement.projectId,
      kind: movement.kind,
      amount: movement.amount,
      fxRate: movement.fxRate,
      occurredOn: movement.occurredOn,
      note: movement.note ?? "",
    });
    setOpen(true);
  }

  function remove(id: string) {
    startTransition(async () => {
      try {
        await removeMovement(id);
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible de supprimer le mouvement",
        );
      }
    });
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="grid gap-1 text-sm">
          Type
          <select
            className="border border-border bg-background px-3"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">Tous</option>
            <option value="payment">Versements</option>
            <option value="refund">Remboursements</option>
            <option value="discount">Rabais</option>
          </select>
        </label>
        <Button onClick={startCreate} className="sm:ml-auto">
          <Plus size={20} aria-hidden="true" />
          Ajouter un mouvement
        </Button>
      </div>

      {movements.length === 0 ? (
        <section className="mt-6 border border-border bg-surface p-6">
          <p className="text-sm text-muted">Aucun mouvement financier.</p>
        </section>
      ) : (
        <div className="mt-6 divide-y divide-border border-y border-border">
          {movements.map((movement) => {
            const project = projects.find(
              (item) => item.id === movement.projectId,
            );
            const tone =
              movement.kind === "refund"
                ? "danger"
                : movement.kind === "discount"
                  ? "warning"
                  : "success";
            return (
              <article
                key={movement.id}
                className="grid min-h-20 gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_160px_88px]"
              >
                <div>
                  <p className="font-medium">
                    {movement.note || kindLabels[movement.kind]}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {project?.name ?? "Projet"} · {movement.occurredOn}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <Badge tone={tone}>{kindLabels[movement.kind]}</Badge>
                  <span className="tabular-nums">
                    {movement.kind === "refund" ? "− " : ""}
                    {movement.amount} {project?.currency ?? "USD"}
                  </span>
                </div>
                <div className="flex justify-self-end">
                  <button
                    type="button"
                    className="flex size-11 items-center justify-center"
                    onClick={() => startEdit(movement)}
                    disabled={isPending}
                    aria-label={`Modifier ${kindLabels[movement.kind].toLowerCase()}`}
                  >
                    <Pencil size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="flex size-11 items-center justify-center text-danger"
                    onClick={() => remove(movement.id)}
                    disabled={isPending}
                    aria-label={`Supprimer ${kindLabels[movement.kind].toLowerCase()}`}
                  >
                    <Trash2 size={20} aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {error ? <p className="mt-4 text-sm text-danger">{error}</p> : null}

      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={editingId ? "Modifier le mouvement" : "Ajouter un mouvement"}
      >
        <form
          className="mt-4 grid gap-4"
          onSubmit={form.handleSubmit(submit)}
          noValidate
        >
          <label className="grid gap-1 text-sm font-medium">
            Projet
            <select
              className="border border-border bg-background px-3"
              {...projectField}
              onChange={(event) => {
                projectField.onChange(event);
                const project = projects.find(
                  (item) => item.id === event.target.value,
                );
                if (
                  project &&
                  (!editingId || project.id !== editingProjectId)
                ) {
                  form.setValue("fxRate", fxRates[project.currency] ?? "1");
                }
              }}
            >
              {projects
                .filter(
                  (project) =>
                    project.status !== "cancelled" ||
                    project.id === editingProjectId,
                )
                .map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Type
            <select
              className="border border-border bg-background px-3"
              {...form.register("kind")}
            >
              <option value="payment">Versement</option>
              <option value="refund">Remboursement</option>
              <option value="discount">Rabais</option>
            </select>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium">
              Montant
              <Input
                inputMode="decimal"
                placeholder="0.00"
                {...form.register("amount")}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Taux vers devise de base
              <Input inputMode="decimal" {...form.register("fxRate")} />
            </label>
          </div>
          <label className="grid gap-1 text-sm font-medium">
            Date
            <Input type="date" {...form.register("occurredOn")} />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Note
            <Input {...form.register("note")} />
          </label>
          {Object.values(form.formState.errors).map((issue) => (
            <p key={issue.message} className="text-sm text-danger">
              {issue.message}
            </p>
          ))}
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={isPending} className="flex-1">
              {isPending
                ? "Enregistrement…"
                : editingId
                  ? "Enregistrer les modifications"
                  : "Enregistrer"}
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
