import { describe, expect, it } from "vitest";

import type {
  Category,
  Client,
  Expense,
  Payment,
  Project,
  WorkLog,
} from "@/data/repositories/types";
import { buildStatistics } from "./statistics";

const project = (id: string, clientId = "client-1"): Project => ({
  id,
  userId: "user-1",
  clientId,
  categoryId: "category-1",
  templateId: null,
  name: id,
  status: "completed",
  billingMode: "fixed",
  startDate: "2026-11-01",
  dueDate: "2026-11-30",
  completedAt: "2026-12-01",
  totalPrice: "100.00",
  currency: "USD",
  retainedAmount: "0.00",
  retainedFxRate: "1",
  deliverables: [],
  archivedAt: null,
});

const client = (id: string, isSelf = false): Client => ({
  id,
  userId: "user-1",
  type: "person",
  firstName: id === "client-1" ? "Ada" : "Marc",
  lastName: "Freelance",
  companyName: null,
  address: null,
  phone: null,
  email: null,
  isSelf,
  archivedAt: null,
});

const category: Category = {
  id: "category-1",
  userId: "user-1",
  name: "Développement web",
  isDefault: true,
  archivedAt: null,
};

const payment = (
  id: string,
  kind: Payment["kind"],
  amount: string,
  amountBase: string,
  occurredOn: string,
): Payment => ({
  id,
  userId: "user-1",
  projectId: "project-1",
  kind,
  amount,
  fxRate: "2",
  amountBase,
  occurredOn,
  note: null,
});

const expense = (
  id: string,
  projectId: string | null,
  amountBase: string,
  incurredOn: string,
): Expense => ({
  id,
  userId: "user-1",
  projectId,
  description: id,
  amount: amountBase,
  currency: "USD",
  fxRate: "1",
  amountBase,
  incurredOn,
  recurringRuleId: null,
});

const workLog = (id: string, projectId: string): WorkLog => ({
  id,
  userId: "user-1",
  projectId,
  workDate: "2026-12-01",
  note: null,
});

describe("statistiques", () => {
  it("reconnaît le revenu à la livraison et agrège marge, jours et mois", () => {
    const report = buildStatistics({
      baseCurrency: "HTG",
      projects: [project("project-1")],
      clients: [client("client-1")],
      categories: [category],
      payments: [
        payment("payment-1", "payment", "100.00", "200.00", "2026-11-20"),
        payment("refund-1", "refund", "20.00", "40.00", "2026-12-04"),
      ],
      expenses: [
        expense("project-cost", "project-1", "20.00", "2026-12-02"),
        expense("general-cost", null, "5.00", "2026-12-03"),
      ],
      workLogs: [
        workLog("work-1", "project-1"),
        workLog("work-2", "project-1"),
      ],
      statusHistory: [],
    });

    expect(report).toMatchObject({
      totalEarnedBase: "160.00",
      totalExpensesBase: "25.00",
      totalMarginBase: "135.00",
    });
    expect(report.projects).toMatchObject([
      {
        earnedBase: "160.00",
        expensesBase: "20.00",
        marginBase: "140.00",
        workDays: 2,
        marginPerDayBase: "70.00",
      },
    ]);
    expect(report.categories).toMatchObject([{ marginBase: "140.00" }]);
    expect(report.clients).toMatchObject([{ name: "Ada Freelance" }]);
    expect(report.months).toEqual([
      {
        month: "2026-12",
        earnedBase: "160.00",
        expensesBase: "25.00",
        marginBase: "135.00",
      },
    ]);
  });

  it("exclut le revenu des projets personnels tout en conservant leurs coûts", () => {
    const personalProject = {
      ...project("personal-project", "self"),
      billingMode: "recurring" as const,
      completedAt: null,
      totalPrice: null,
    };
    const personalPayment = {
      ...payment(
        "personal-payment",
        "payment",
        "100.00",
        "200.00",
        "2026-12-01",
      ),
      projectId: personalProject.id,
    };
    const report = buildStatistics({
      baseCurrency: "USD",
      projects: [personalProject],
      clients: [client("self", true)],
      categories: [category],
      payments: [personalPayment],
      expenses: [
        expense("personal-cost", personalProject.id, "15.00", "2026-12-01"),
      ],
      workLogs: [],
      statusHistory: [],
    });

    expect(report.projects[0]).toMatchObject({
      earnedBase: "0.00",
      expensesBase: "15.00",
      marginBase: "-15.00",
      marginPerDayBase: null,
    });
    expect(report.totalEarnedBase).toBe("0.00");
  });

  it("convertit l'acompte conservé avec le taux figé à l'annulation", () => {
    const cancelledProject = {
      ...project("project-cancelled"),
      status: "cancelled" as const,
      completedAt: null,
      retainedAmount: "25.00",
      retainedFxRate: "2",
    };
    const report = buildStatistics({
      baseCurrency: "HTG",
      projects: [cancelledProject],
      clients: [client("client-1")],
      categories: [category],
      payments: [],
      expenses: [],
      workLogs: [],
      statusHistory: [
        {
          id: "history-cancelled",
          userId: "user-1",
          projectId: cancelledProject.id,
          fromStatus: "active",
          toStatus: "cancelled",
          changedOn: "2026-12-01",
        },
      ],
    });

    expect(report.totalEarnedBase).toBe("50.00");
    expect(report.months).toMatchObject([
      { month: "2026-12", earnedBase: "50.00" },
    ]);
  });
});
