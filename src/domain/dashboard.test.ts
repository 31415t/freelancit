import { describe, expect, it } from "vitest";

import type {
  Expense,
  Payment,
  Project,
  RecurringOccurrence,
} from "@/data/repositories/types";
import { dashboardMetrics } from "./dashboard";

const project = (
  id: string,
  status: Project["status"],
  billingMode: Project["billingMode"] = "fixed",
  dueDate: string | null = null,
): Project => ({
  id,
  userId: "user-1",
  clientId: "client-1",
  categoryId: "category-1",
  templateId: null,
  name: id,
  status,
  billingMode,
  startDate: "2026-11-01",
  dueDate,
  completedAt: status === "completed" ? "2026-12-01" : null,
  totalPrice: billingMode === "fixed" ? "100.00" : null,
  currency: "USD",
  retainedAmount: "0.00",
  retainedFxRate: "1",
  deliverables: [],
  archivedAt: null,
});

const payment = (
  id: string,
  projectId: string,
  kind: Payment["kind"],
  amount: string,
  amountBase: string,
  occurredOn: string,
): Payment => ({
  id,
  userId: "user-1",
  projectId,
  kind,
  amount,
  fxRate: "1",
  amountBase,
  occurredOn,
  note: null,
});

describe("tableau de bord", () => {
  it("calcule les totaux du mois et respecte la reconnaissance au jour de livraison", () => {
    const projects = [
      project("fixed", "completed"),
      project("recurring", "active", "recurring"),
    ];
    const payments = [
      payment(
        "paid-this-month",
        "fixed",
        "payment",
        "30.00",
        "30.00",
        "2026-12-01",
      ),
      payment(
        "paid-before",
        "fixed",
        "payment",
        "50.00",
        "50.00",
        "2026-11-30",
      ),
      payment(
        "recurring-payment",
        "recurring",
        "payment",
        "120.00",
        "120.00",
        "2026-12-01",
      ),
    ];
    const expenses: Expense[] = [
      {
        id: "expense",
        userId: "user-1",
        projectId: null,
        description: "Hébergement",
        amount: "20.00",
        currency: "USD",
        fxRate: "1",
        amountBase: "20.00",
        incurredOn: "2026-12-01",
        recurringRuleId: null,
      },
    ];

    const metrics = dashboardMetrics({
      today: "2026-12-01",
      baseCurrency: "USD",
      projects,
      payments,
      expenses,
      pendingOccurrences: [] as RecurringOccurrence[],
      statusHistory: [],
    });

    expect(metrics).toMatchObject({
      collectedBase: "150.00",
      earnedBase: "200.00",
      expensesBase: "20.00",
      marginBase: "180.00",
    });
  });

  it("sépare les retards des échéances dans les sept prochains jours", () => {
    const metrics = dashboardMetrics({
      today: "2026-12-01",
      baseCurrency: "USD",
      projects: [
        project("late", "active", "fixed", "2026-11-30"),
        project("today", "active", "fixed", "2026-12-01"),
        project("last-day", "paused", "fixed", "2026-12-08"),
        project("outside-window", "active", "fixed", "2026-12-09"),
      ],
      payments: [],
      expenses: [],
      pendingOccurrences: [
        {
          id: "occurrence",
          userId: "user-1",
          ruleId: "rule-1",
          dueOn: "2026-12-01",
          status: "pending",
          confirmedAmount: "10.00",
          paymentId: null,
          expenseId: null,
        },
      ],
      statusHistory: [],
    });

    expect(metrics.activeProjectCount).toBe(3);
    expect(metrics.pausedProjectCount).toBe(1);
    expect(metrics.overdueProjects.map(({ id }) => id)).toEqual(["late"]);
    expect(metrics.upcomingProjects.map(({ id }) => id)).toEqual([
      "today",
      "last-day",
    ]);
    expect(metrics.pendingOccurrences).toBe(1);
  });

  it("groupe le solde restant par devise au lieu d'additionner des montants incompatibles", () => {
    const metrics = dashboardMetrics({
      today: "2026-12-01",
      baseCurrency: "USD",
      projects: [
        { ...project("usd", "active"), totalPrice: "100.00", currency: "USD" },
        { ...project("htg", "active"), totalPrice: "200.00", currency: "HTG" },
      ],
      payments: [],
      expenses: [],
      pendingOccurrences: [],
      statusHistory: [],
    });

    expect(metrics.outstandingByCurrency).toEqual([
      { currency: "HTG", amount: "200.00" },
      { currency: "USD", amount: "100.00" },
    ]);
  });

  it("reconnaît le montant conservé au mois de l'annulation", () => {
    const cancelled = {
      ...project("cancelled", "cancelled"),
      retainedAmount: "25.00",
      retainedFxRate: "2",
    };
    const metrics = dashboardMetrics({
      today: "2026-12-01",
      baseCurrency: "USD",
      projects: [cancelled],
      payments: [
        payment(
          "cancelled-payment",
          "cancelled",
          "payment",
          "100.00",
          "200.00",
          "2026-12-01",
        ),
        payment(
          "cancelled-refund",
          "cancelled",
          "refund",
          "50.00",
          "100.00",
          "2026-12-01",
        ),
      ],
      expenses: [],
      pendingOccurrences: [],
      statusHistory: [
        {
          id: "cancelled-history",
          userId: "user-1",
          projectId: "cancelled",
          fromStatus: "active",
          toStatus: "cancelled",
          changedOn: "2026-12-01",
        },
      ],
    });

    expect(metrics.earnedBase).toBe("50.00");
  });
});
