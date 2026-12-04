"use client";

import { Pause, Pencil, Play, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import type { Project, RecurringRule } from "@/data/repositories/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import {
  createRecurringRule,
  setRecurringRuleActive,
  updateRecurringRule,
} from "@/features/recurring/actions";
import {
  recurringRuleSchema,
  type RecurringRuleInput,
} from "@/features/recurring/schemas";

const cycleLabels = {
  weekly: "Chaque semaine",
  monthly: "Chaque mois",
  quarterly: "Chaque trimestre",
  yearly: "Chaque année",
};

export function RecurringRuleList({
  rules,
  projects,
  today,
}: {
  rules: RecurringRule[];
  projects: Project[];
  today: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const form = useForm<RecurringRuleInput>({
    resolver: zodResolver(recurringRuleSchema),
    defaultValues: {
      kind: "expense",
      projectId: "",
      description: "",
      amount: "",
      currency: "USD",
      cycle: "monthly",
      nextDueOn: today,
      endOn: "",
      isActive: true,
    },
  });
  const kindField = form.register("kind");
  const projectField = form.register("projectId");
  const currencyField = form.register("currency");
  const kind = useWatch({ control: form.control, name: "kind" });

  function startCreate() {
    setEditingId(null);
    setError(null);
    form.reset({
      kind: "expense",
      projectId: "",
      description: "",
      amount: "",
      currency: "USD",
      cycle: "monthly",
      nextDueOn: today,
      endOn: "",
      isActive: true,
    });
    setOpen(true);
  }

  function startEdit(rule: RecurringRule) {
    setEditingId(rule.id);
    setError(null);
    form.reset({
      ...rule,
      projectId: rule.projectId ?? "",
      endOn: rule.endOn ?? "",
      currency: rule.currency === "HTG" ? "HTG" : "USD",
    });
    setOpen(true);
  }

  function submit(input: RecurringRuleInput) {
    setError(null);
    startTransition(async () => {
      try {
        if (editingId) {
          await updateRecurringRule(editingId, input);
        } else {
          await createRecurringRule(input);
        }
        setOpen(false);
        setEditingId(null);
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible d'enregistrer la règle",
        );
      }
    });
  }

  function toggleActive(rule: RecurringRule) {
    setError(null);
    startTransition(async () => {
      try {
        await setRecurringRuleActive(rule.id, !rule.isActive);
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible de modifier la règle",
        );
      }
    });
  }

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {rules.length} règle{rules.length === 1 ? "" : "s"}
        </p>
        <Button onClick={startCreate}>
          <Plus size={18} aria-hidden="true" />
          Ajouter une règle
        </Button>
      </div>
      {rules.length === 0 ? (
        <p className="mt-4 border border-border bg-surface p-5 text-sm text-muted">
          Aucune règle récurrente.
        </p>
      ) : (
        <div className="mt-4 divide-y divide-border border-y border-border">
          {rules.map((rule) => {
            const project = projects.find((item) => item.id === rule.projectId);
            return (
              <article
                key={rule.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{rule.description}</p>
                  <p className="mt-1 text-sm text-muted">
                    {rule.amount} {rule.currency} · {cycleLabels[rule.cycle]} ·
                    Prochaine : {rule.nextDueOn}
                    {project ? ` · ${project.name}` : " · Charge générale"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Badge tone={rule.isActive ? "success" : "warning"}>
                    {rule.isActive ? "Active" : "En pause"}
                  </Badge>
                  <button
                    type="button"
                    className="flex size-11 items-center justify-center"
                    aria-label={`Modifier ${rule.description}`}
                    onClick={() => startEdit(rule)}
                    disabled={isPending}
                  >
                    <Pencil size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="flex size-11 items-center justify-center"
                    aria-label={
                      rule.isActive
                        ? `Mettre en pause ${rule.description}`
                        : `Réactiver ${rule.description}`
                    }
                    onClick={() => toggleActive(rule)}
                    disabled={isPending}
                  >
                    {rule.isActive ? (
                      <Pause size={18} aria-hidden="true" />
                    ) : (
                      <Play size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {error ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={editingId ? "Modifier la règle" : "Ajouter une règle"}
      >
        <form className="mt-4 grid gap-4" onSubmit={form.handleSubmit(submit)}>
          <label className="grid gap-1 text-sm font-medium">
            Type
            <select
              className="min-h-11 border border-border bg-background px-3 text-base"
              {...kindField}
              onChange={(event) => {
                kindField.onChange(event);
                form.setValue("projectId", "");
              }}
            >
              <option value="expense">Dépense</option>
              <option value="income">Revenu</option>
            </select>
          </label>
          {kind === "income" ? (
            <label className="grid gap-1 text-sm font-medium">
              Projet récurrent
              <select
                className="min-h-11 border border-border bg-background px-3 text-base"
                {...projectField}
                onChange={(event) => {
                  projectField.onChange(event);
                  const project = projects.find(
                    (item) => item.id === event.target.value,
                  );
                  if (project) {
                    form.setValue(
                      "currency",
                      project.currency === "HTG" ? "HTG" : "USD",
                    );
                    form.setValue("description", project.name);
                  }
                }}
              >
                <option value="">Choisir un projet</option>
                {projects
                  .filter(
                    (project) =>
                      project.billingMode === "recurring" &&
                      project.status !== "cancelled",
                  )
                  .map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
              </select>
              {form.formState.errors.projectId ? (
                <span className="text-sm text-danger">
                  {form.formState.errors.projectId.message}
                </span>
              ) : null}
            </label>
          ) : (
            <label className="grid gap-1 text-sm font-medium">
              Projet lié (facultatif)
              <select
                className="min-h-11 border border-border bg-background px-3 text-base"
                {...projectField}
              >
                <option value="">Charge générale</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="grid gap-1 text-sm font-medium">
            Description
            <Input {...form.register("description")} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium">
              Montant
              <Input inputMode="decimal" {...form.register("amount")} />
              {form.formState.errors.amount ? (
                <span className="text-sm text-danger">
                  {form.formState.errors.amount.message}
                </span>
              ) : null}
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Devise
              <select
                className="min-h-11 border border-border bg-background px-3 text-base"
                {...currencyField}
                onChange={(event) => {
                  currencyField.onChange(event);
                }}
              >
                <option value="USD">USD</option>
                <option value="HTG">HTG</option>
              </select>
            </label>
          </div>
          <label className="grid gap-1 text-sm font-medium">
            Récurrence
            <select
              className="min-h-11 border border-border bg-background px-3 text-base"
              {...form.register("cycle")}
            >
              <option value="weekly">Chaque semaine</option>
              <option value="monthly">Chaque mois</option>
              <option value="quarterly">Chaque trimestre</option>
              <option value="yearly">Chaque année</option>
            </select>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium">
              Prochaine échéance
              <Input type="date" {...form.register("nextDueOn")} />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Date de fin (facultative)
              <Input type="date" {...form.register("endOn")} />
            </label>
          </div>
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={isPending} className="flex-1">
              {isPending ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
        </form>
      </Sheet>
    </section>
  );
}
