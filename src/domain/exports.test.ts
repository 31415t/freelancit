import { describe, expect, it } from "vitest";

import type {
  Category,
  Client,
  Expense,
  Payment,
  Project,
} from "@/data/repositories/types";
import {
  exportExpensesCsv,
  exportPaymentsCsv,
  exportProjectsCsv,
  type ExportData,
} from "./exports";

const client: Client = {
  id: "client-1",
  userId: "user-1",
  type: "person",
  firstName: "Ada",
  lastName: "Lovelace",
  companyName: null,
  address: null,
  phone: null,
  email: null,
  isSelf: false,
  archivedAt: null,
};

const category: Category = {
  id: "category-1",
  userId: "user-1",
  name: "Conception",
  isDefault: false,
  archivedAt: null,
};

const project: Project = {
  id: "project-1",
  userId: "user-1",
  clientId: client.id,
  categoryId: category.id,
  templateId: null,
  name: "Identité visuelle",
  status: "active",
  billingMode: "fixed",
  startDate: "2026-12-01",
  dueDate: "2026-12-15",
  completedAt: null,
  totalPrice: "500.00",
  currency: "USD",
  retainedAmount: "0.00",
  retainedFxRate: "1",
  deliverables: [],
  archivedAt: null,
};

const payment: Payment = {
  id: "payment-1",
  userId: "user-1",
  projectId: project.id,
  kind: "payment",
  amount: "100.00",
  fxRate: "1.25",
  amountBase: "125.00",
  occurredOn: "2026-12-02",
  note: "Acompte, première partie",
};

const expenses: Expense[] = [
  {
    id: "expense-1",
    userId: "user-1",
    projectId: project.id,
    description: "Nom de domaine",
    amount: "20.00",
    currency: "USD",
    fxRate: "1",
    amountBase: "20.00",
    incurredOn: "2026-12-03",
    recurringRuleId: null,
  },
  {
    id: "expense-2",
    userId: "user-1",
    projectId: null,
    description: "Abonnement général",
    amount: "1000.00",
    currency: "HTG",
    fxRate: "0.0077",
    amountBase: "7.70",
    incurredOn: "2026-12-04",
    recurringRuleId: "rule-1",
  },
];

const data: ExportData = {
  projects: [project],
  clients: [client],
  categories: [category],
  payments: [payment],
  expenses,
};

describe("exports CSV", () => {
  it("exporte les projets avec les noms du client et de la catégorie", () => {
    const csv = exportProjectsCsv(data);

    expect(csv).toContain('"Identité visuelle","Ada Lovelace","Conception"');
    expect(csv).toContain('"500.00","USD","0.00","1"');
  });

  it("exporte les mouvements avec leur devise, taux et montant de base", () => {
    const csv = exportPaymentsCsv(data);

    expect(csv).toContain('"Versement","100.00","USD","1.25","125.00"');
    expect(csv).toContain('"Acompte, première partie"');
  });

  it("exporte les dépenses de projet et générales", () => {
    const csv = exportExpensesCsv(data);

    expect(csv).toContain('"project-1","Identité visuelle","Nom de domaine"');
    expect(csv).toContain('"","","Abonnement général","1000.00","HTG"');
  });
});
