"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import type { Expense, Project } from "@/data/repositories/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import {
  createExpense,
  removeExpense,
  updateExpense,
} from "@/features/expenses/actions";
import { expenseSchema, type ExpenseInput } from "@/features/expenses/schemas";

interface ExpenseListProps {
  initialExpenses: Expense[];
  projects: Project[];
  fxRates: Record<string, string>;
  baseCurrency: string;
  today: string;
}

export function ExpenseList({
  initialExpenses,
  projects,
  fxRates,
  baseCurrency,
  today,
}: ExpenseListProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const form = useForm<ExpenseInput>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      projectId: "",
      description: "",
      amount: "",
      currency: baseCurrency === "HTG" ? "HTG" : "USD",
      fxRate: fxRates[baseCurrency] ?? "1",
      incurredOn: today,
    },
  });
  const currencyField = form.register("currency");
  const expenses = useMemo(
    () =>
      [...initialExpenses].sort((left, right) =>
        right.incurredOn.localeCompare(left.incurredOn),
      ),
    [initialExpenses],
  );

  function startCreate() {
    setError(null);
    setEditingId(null);
    form.reset({
      projectId: "",
      description: "",
      amount: "",
      currency: baseCurrency === "HTG" ? "HTG" : "USD",
      fxRate: fxRates[baseCurrency] ?? "1",
      incurredOn: today,
    });
    setOpen(true);
  }

  function startEdit(expense: Expense) {
    setError(null);
    setEditingId(expense.id);
    form.reset({
      projectId: expense.projectId ?? "",
      description: expense.description,
      amount: expense.amount,
      currency: expense.currency === "HTG" ? "HTG" : "USD",
      fxRate: expense.fxRate,
      incurredOn: expense.incurredOn,
    });
    setOpen(true);
  }

  function submit(input: ExpenseInput) {
    setError(null);
    startTransition(async () => {
      try {
        if (editingId) {
          await updateExpense(editingId, input);
        } else {
          await createExpense(input);
        }
        setOpen(false);
        setEditingId(null);
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible d'enregistrer la dépense",
        );
      }
    });
  }

  function remove(id: string) {
    setError(null);
    startTransition(async () => {
      try {
        await removeExpense(id);
        setConfirmingId(null);
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible de supprimer la dépense",
        );
      }
    });
  }

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {expenses.length} dépense{expenses.length === 1 ? "" : "s"}
        </p>
        <Button onClick={startCreate}>
          <Plus size={18} aria-hidden="true" />
          Ajouter une dépense
        </Button>
      </div>
      {expenses.length === 0 ? (
        <div className="mt-4 border border-border bg-surface p-5">
          <p className="text-sm text-muted">Aucune dépense enregistrée.</p>
        </div>
      ) : (
        <div className="mt-4 divide-y divide-border border-y border-border">
          {expenses.map((expense) => {
            const project = projects.find(
              (item) => item.id === expense.projectId,
            );
            return (
              <article
                key={expense.id}
                className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{expense.description}</p>
                  <p className="mt-1 text-sm text-muted">
                    {expense.incurredOn} · {project?.name ?? "Charge générale"}
                    {expense.recurringRuleId ? " · Récurrente" : ""}
                  </p>
                </div>
                <p className="tabular-nums sm:self-center">
                  {expense.amount} {expense.currency}
                  <span className="ml-2 text-xs text-muted">
                    (taux {expense.fxRate})
                  </span>
                </p>
                <div className="flex justify-self-end">
                  <button
                    type="button"
                    className="flex size-11 items-center justify-center"
                    aria-label={`Modifier ${expense.description}`}
                    onClick={() => startEdit(expense)}
                    disabled={isPending}
                  >
                    <Pencil size={18} aria-hidden="true" />
                  </button>
                  {confirmingId === expense.id ? (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="danger"
                        disabled={isPending}
                        onClick={() => remove(expense.id)}
                      >
                        Confirmer
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => setConfirmingId(null)}
                      >
                        Garder
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="flex size-11 items-center justify-center text-danger"
                      aria-label={`Supprimer ${expense.description}`}
                      onClick={() => setConfirmingId(expense.id)}
                      disabled={isPending}
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  )}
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
        title={editingId ? "Modifier la dépense" : "Ajouter une dépense"}
      >
        <form className="mt-4 grid gap-4" onSubmit={form.handleSubmit(submit)}>
          <label className="grid gap-1 text-sm font-medium">
            Description
            <Input {...form.register("description")} />
            {form.formState.errors.description ? (
              <span className="text-sm text-danger">
                {form.formState.errors.description.message}
              </span>
            ) : null}
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Projet
            <select
              className="min-h-11 border border-border bg-background px-3 text-base"
              {...form.register("projectId")}
            >
              <option value="">Charge générale</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="grid gap-1 text-sm font-medium">
              Montant
              <Input inputMode="decimal" {...form.register("amount")} />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Devise
              <select
                className="min-h-11 border border-border bg-background px-3 text-base"
                {...currencyField}
                onChange={(event) => {
                  currencyField.onChange(event);
                  const rate = fxRates[event.target.value];
                  if (rate) form.setValue("fxRate", rate);
                }}
              >
                <option value="USD">USD</option>
                <option value="HTG">HTG</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Taux vers devise de base
              <Input inputMode="decimal" {...form.register("fxRate")} />
            </label>
          </div>
          <label className="grid gap-1 text-sm font-medium">
            Date
            <Input type="date" {...form.register("incurredOn")} />
          </label>
          {Object.values(form.formState.errors).map((issue) => (
            <p key={issue.message} className="text-sm text-danger">
              {issue.message}
            </p>
          ))}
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
