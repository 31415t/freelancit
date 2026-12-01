"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import type {
  Client,
  Expense,
  Payment,
  Project,
  ProjectStatus,
  WorkLog,
} from "@/data/repositories/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { setProjectStatus } from "@/features/projects/actions";
import { cancelProject } from "@/features/projects/actions";
import { Sheet } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";

interface ProjectDetailProps {
  project: Project;
  client: Client | null;
  payments: Payment[];
  expenses: Expense[];
  workLogs: WorkLog[];
}

const statusLabels: Record<ProjectStatus, string> = {
  active: "Actif",
  paused: "En pause",
  completed: "Terminé",
  cancelled: "Annulé",
};

export function ProjectDetail({
  project,
  client,
  payments,
  expenses,
  workLogs,
}: ProjectDetailProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [retainedAmount, setRetainedAmount] = useState(project.retainedAmount);
  const [retainedFxRate, setRetainedFxRate] = useState(project.retainedFxRate);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundFxRate, setRefundFxRate] = useState(
    payments.at(-1)?.fxRate ?? "1",
  );
  const [cancelError, setCancelError] = useState<string | null>(null);

  function changeStatus(status: ProjectStatus) {
    startTransition(async () => {
      await setProjectStatus(
        project.id,
        status,
        new Date().toISOString().slice(0, 10),
      );
      router.refresh();
    });
  }

  function confirmCancellation() {
    setCancelError(null);
    startTransition(async () => {
      try {
        await cancelProject(
          project.id,
          retainedAmount,
          retainedFxRate,
          refundAmount,
          refundFxRate,
          new Date().toISOString().slice(0, 10),
        );
        setCancelOpen(false);
        router.refresh();
      } catch (caught) {
        setCancelError(
          caught instanceof Error
            ? caught.message
            : "Impossible d'annuler le projet",
        );
      }
    });
  }

  const clientName =
    client?.type === "company"
      ? client.companyName
      : [client?.firstName, client?.lastName].filter(Boolean).join(" ");

  return (
    <main className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8">
      <header className="border-b border-border pb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted">{clientName || "Client"}</p>
            <h1 className="mt-1 text-2xl font-semibold">{project.name}</h1>
          </div>
          <Badge tone={project.status === "cancelled" ? "danger" : "info"}>
            {statusLabels[project.status]}
          </Badge>
        </div>
        {project.dueDate ? (
          <p className="mt-3 text-sm text-muted">
            Échéance : {project.dueDate}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          {(project.status === "active" || project.status === "paused") && (
            <>
              <Button
                disabled={isPending}
                onClick={() =>
                  changeStatus(
                    project.status === "active" ? "paused" : "active",
                  )
                }
                variant="secondary"
              >
                {project.status === "active" ? "Mettre en pause" : "Réactiver"}
              </Button>
              <Button
                disabled={isPending}
                onClick={() => changeStatus("completed")}
              >
                Terminer
              </Button>
              <Button
                disabled={isPending}
                variant="danger"
                onClick={() => setCancelOpen(true)}
              >
                Annuler
              </Button>
            </>
          )}
          {project.status === "completed" || project.status === "cancelled" ? (
            <Button
              variant="secondary"
              disabled={isPending}
              onClick={() => changeStatus("active")}
            >
              Réouvrir
            </Button>
          ) : null}
        </div>
      </header>

      <Tabs defaultValue="overview" className="mt-2">
        <TabsList>
          <TabsTrigger value="overview">Aperçu</TabsTrigger>
          <TabsTrigger value="payments">Paiements</TabsTrigger>
          <TabsTrigger value="expenses">Dépenses</TabsTrigger>
          <TabsTrigger value="activity">Activité</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <div className="grid gap-4 sm:grid-cols-2">
            <section className="border border-border p-4">
              <h2 className="font-medium">Finances</h2>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <dt className="text-muted">Prix</dt>
                <dd className="text-right tabular-nums">
                  {project.totalPrice ?? "Récurrent"} {project.currency}
                </dd>
                <dt className="text-muted">Retenu</dt>
                <dd className="text-right tabular-nums">
                  {project.retainedAmount} {project.currency}
                </dd>
              </dl>
            </section>
            <section className="border border-border p-4">
              <h2 className="font-medium">Livrables</h2>
              <ul className="mt-3 grid gap-2">
                {project.deliverables.map((deliverable) => (
                  <li
                    key={deliverable.label}
                    className="min-h-11 border-b border-border py-2 text-sm"
                  >
                    {deliverable.done ? "Fait" : "À faire"} ·{" "}
                    {deliverable.label}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </TabsContent>
        <TabsContent value="payments">
          {payments.length === 0 ? (
            <p className="text-sm text-muted">Aucun mouvement financier.</p>
          ) : (
            <div className="divide-y divide-border border-y border-border">
              {payments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex min-h-14 items-center justify-between gap-3 text-sm"
                >
                  <span>{payment.note || payment.kind}</span>
                  <span className="tabular-nums">
                    {payment.amount} {project.currency}
                  </span>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="expenses">
          {expenses.length === 0 ? (
            <p className="text-sm text-muted">Aucune dépense liée.</p>
          ) : (
            <div className="divide-y divide-border border-y border-border">
              {expenses.map((expense) => (
                <div
                  key={expense.id}
                  className="flex min-h-14 items-center justify-between gap-3 text-sm"
                >
                  <span>{expense.description}</span>
                  <span className="tabular-nums">
                    {expense.amount} {expense.currency}
                  </span>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="activity">
          {workLogs.length === 0 ? (
            <p className="text-sm text-muted">Aucune journée enregistrée.</p>
          ) : (
            <div className="divide-y divide-border border-y border-border">
              {workLogs.map((log) => (
                <div key={log.id} className="min-h-14 py-3 text-sm">
                  <p>{log.workDate}</p>
                  {log.note ? (
                    <p className="mt-1 text-muted">{log.note}</p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
      <Sheet
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Annuler le projet"
      >
        <div className="mt-4 grid gap-4">
          <p className="text-sm text-muted">
            Choisissez le montant conservé ou remboursez une partie des
            encaissements.
          </p>
          <label className="grid gap-1 text-sm font-medium">
            Acompte conservé
            <Input
              inputMode="decimal"
              value={retainedAmount}
              onChange={(event) => setRetainedAmount(event.target.value)}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Taux de l&apos;acompte conservé vers la devise de base
            <Input
              inputMode="decimal"
              value={retainedFxRate}
              onChange={(event) => setRetainedFxRate(event.target.value)}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Remboursement
            <Input
              inputMode="decimal"
              value={refundAmount}
              onChange={(event) => setRefundAmount(event.target.value)}
              placeholder="0.00"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Taux vers devise de base
            <Input
              inputMode="decimal"
              value={refundFxRate}
              onChange={(event) => setRefundFxRate(event.target.value)}
            />
          </label>
          {cancelError ? (
            <p className="text-sm text-danger">{cancelError}</p>
          ) : null}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>
              Retour
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              disabled={isPending}
              onClick={confirmCancellation}
            >
              Confirmer l&apos;annulation
            </Button>
          </div>
        </div>
      </Sheet>
    </main>
  );
}
