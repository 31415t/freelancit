"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import type {
  Project,
  RecurringOccurrence,
  RecurringRule,
} from "@/data/repositories/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  confirmRecurringOccurrence,
  skipRecurringOccurrence,
} from "@/features/recurring/actions";

export function OccurrenceInbox({
  occurrences,
  rules,
  projects,
  fxRates,
}: {
  occurrences: RecurringOccurrence[];
  rules: RecurringRule[];
  projects: Project[];
  fxRates: Record<string, string>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const pending = occurrences.filter((item) => item.status === "pending");
  const processed = occurrences.filter((item) => item.status !== "pending");

  function handleConfirm(occurrence: RecurringOccurrence, form: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        await confirmRecurringOccurrence(occurrence.id, {
          amount: String(form.get("amount") ?? ""),
          fxRate: String(form.get("fxRate") ?? ""),
        });
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible de confirmer l'échéance",
        );
      }
    });
  }

  function skip(id: string) {
    setError(null);
    startTransition(async () => {
      try {
        await skipRecurringOccurrence(id);
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible d'ignorer l'échéance",
        );
      }
    });
  }

  return (
    <section>
      <h2 className="text-lg font-medium">Échéances à traiter</h2>
      {pending.length === 0 ? (
        <p className="mt-3 border border-border bg-surface p-4 text-sm text-muted">
          Aucune échéance en attente.
        </p>
      ) : (
        <div className="mt-3 divide-y divide-border border-y border-border">
          {pending.map((occurrence) => {
            const rule = rules.find((item) => item.id === occurrence.ruleId);
            if (!rule) return null;
            const project = projects.find((item) => item.id === rule.projectId);
            return (
              <article key={occurrence.id} className="grid gap-3 py-4">
                <div>
                  <p className="font-medium">{rule.description}</p>
                  <p className="mt-1 text-sm text-muted">
                    {occurrence.dueOn} ·{" "}
                    {rule.kind === "income" ? "Revenu" : "Dépense"}
                    {project ? ` · ${project.name}` : " · Charge générale"}
                  </p>
                </div>
                <form
                  className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto]"
                  action={(form) => handleConfirm(occurrence, form)}
                >
                  <label className="grid gap-1 text-sm">
                    Montant confirmé
                    <Input
                      name="amount"
                      inputMode="decimal"
                      defaultValue={occurrence.confirmedAmount || rule.amount}
                    />
                  </label>
                  <label className="grid gap-1 text-sm">
                    Taux vers devise de base
                    <Input
                      name="fxRate"
                      inputMode="decimal"
                      defaultValue={fxRates[rule.currency] ?? "1"}
                    />
                  </label>
                  <Button
                    type="submit"
                    disabled={isPending}
                    className="self-end"
                  >
                    Confirmer
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={isPending}
                    onClick={() => skip(occurrence.id)}
                    className="self-end"
                  >
                    Ignorer
                  </Button>
                </form>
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
      {processed.length ? (
        <details className="mt-6">
          <summary className="min-h-11 cursor-pointer py-3 font-medium">
            Historique des échéances ({processed.length})
          </summary>
          <div className="divide-y divide-border border-y border-border">
            {processed.map((occurrence) => {
              const rule = rules.find((item) => item.id === occurrence.ruleId);
              return (
                <div
                  key={occurrence.id}
                  className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm"
                >
                  <span>
                    {rule?.description ?? "Règle archivée"} · {occurrence.dueOn}
                  </span>
                  <Badge
                    tone={
                      occurrence.status === "confirmed" ? "success" : "warning"
                    }
                  >
                    {occurrence.status === "confirmed"
                      ? "Confirmée"
                      : "Ignorée"}
                  </Badge>
                </div>
              );
            })}
          </div>
        </details>
      ) : null}
    </section>
  );
}
