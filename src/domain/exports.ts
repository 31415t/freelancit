import type {
  Category,
  Client,
  Expense,
  Payment,
  Project,
} from "@/data/repositories/types";
import { serializeCsv, type CsvCell } from "./csv";

export interface ExportData {
  projects: Project[];
  clients: Client[];
  categories: Category[];
  payments: Payment[];
  expenses: Expense[];
}

function clientLabel(client: Client | undefined): string {
  if (!client) return "";
  if (client.type === "company") return client.companyName ?? "";
  return [client.firstName, client.lastName].filter(Boolean).join(" ");
}

const paymentKinds: Record<Payment["kind"], string> = {
  payment: "Versement",
  refund: "Remboursement",
  discount: "Rabais",
};

export function exportProjectsCsv(data: ExportData): string {
  const clients = new Map(data.clients.map((client) => [client.id, client]));
  const categories = new Map(
    data.categories.map((category) => [category.id, category]),
  );
  const rows: CsvCell[][] = [
    [
      "id",
      "nom",
      "client",
      "categorie",
      "statut",
      "mode_facturation",
      "date_debut",
      "date_echeance",
      "date_terminee",
      "prix_total",
      "devise",
      "montant_conserve",
      "taux_montant_conserve",
    ],
  ];

  for (const project of data.projects) {
    rows.push([
      project.id,
      project.name,
      clientLabel(clients.get(project.clientId)),
      categories.get(project.categoryId)?.name ?? "",
      project.status,
      project.billingMode,
      project.startDate,
      project.dueDate,
      project.completedAt,
      project.totalPrice,
      project.currency,
      project.retainedAmount,
      project.retainedFxRate,
    ]);
  }

  return serializeCsv(rows);
}

export function exportPaymentsCsv(data: ExportData): string {
  const projects = new Map(
    data.projects.map((project) => [project.id, project]),
  );
  const rows: CsvCell[][] = [
    [
      "id",
      "projet_id",
      "projet",
      "type",
      "montant",
      "devise",
      "taux_vers_devise_base",
      "montant_devise_base",
      "date",
      "note",
    ],
  ];

  for (const payment of data.payments) {
    const project = projects.get(payment.projectId);
    rows.push([
      payment.id,
      payment.projectId,
      project?.name ?? "",
      paymentKinds[payment.kind],
      payment.amount,
      project?.currency ?? "",
      payment.fxRate,
      payment.amountBase,
      payment.occurredOn,
      payment.note,
    ]);
  }

  return serializeCsv(rows);
}

export function exportExpensesCsv(data: ExportData): string {
  const projects = new Map(
    data.projects.map((project) => [project.id, project]),
  );
  const rows: CsvCell[][] = [
    [
      "id",
      "projet_id",
      "projet",
      "description",
      "montant",
      "devise",
      "taux_vers_devise_base",
      "montant_devise_base",
      "date_engagement",
      "regle_recurrente_id",
    ],
  ];

  for (const expense of data.expenses) {
    const project =
      expense.projectId === null ? undefined : projects.get(expense.projectId);
    rows.push([
      expense.id,
      expense.projectId,
      project?.name ?? "",
      expense.description,
      expense.amount,
      expense.currency,
      expense.fxRate,
      expense.amountBase,
      expense.incurredOn,
      expense.recurringRuleId,
    ]);
  }

  return serializeCsv(rows);
}
