import type {
  Payment,
  Project,
  Expense,
  RecurringOccurrence,
  StatusHistory,
} from "@/data/repositories/types";
import { earningsByMonth } from "./earnings";
import { projectFinancials } from "./project-financials";
import { decimal, roundCurrency, sum } from "./money";

export interface DashboardInput {
  today: string;
  baseCurrency: string;
  projects: Project[];
  payments: Payment[];
  expenses: Expense[];
  pendingOccurrences: RecurringOccurrence[];
  statusHistory: StatusHistory[];
}

export interface CurrencyTotal {
  currency: string;
  amount: string;
}

export interface DashboardMetrics {
  month: string;
  baseCurrency: string;
  activeProjectCount: number;
  pausedProjectCount: number;
  overdueProjects: Project[];
  upcomingProjects: Project[];
  collectedBase: string;
  earnedBase: string;
  expensesBase: string;
  marginBase: string;
  outstandingByCurrency: CurrencyTotal[];
  dueToClientByCurrency: CurrencyTotal[];
  pendingOccurrences: number;
}

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function signedBaseTotal(movements: Payment[], month: string): string {
  return roundCurrency(
    movements.reduce((total, movement) => {
      if (
        movement.occurredOn.slice(0, 7) !== month ||
        movement.kind === "discount"
      ) {
        return total;
      }

      return movement.kind === "refund"
        ? total.minus(decimal(movement.amountBase))
        : total.plus(decimal(movement.amountBase));
    }, decimal("0")),
  );
}

function totalsByCurrency(
  projects: Project[],
  payments: Payment[],
  field: "outstanding" | "dueToClient",
): CurrencyTotal[] {
  const totals = new Map<string, ReturnType<typeof decimal>>();

  for (const project of projects) {
    const financials = projectFinancials({
      status: project.status,
      billingMode: project.billingMode,
      totalPrice: project.totalPrice,
      retainedAmount: project.retainedAmount,
      completedAt: project.completedAt,
      movements: payments
        .filter((payment) => payment.projectId === project.id)
        .map((payment) => ({
          kind: payment.kind,
          amount: payment.amount,
          fxRate: payment.fxRate,
          occurredOn: payment.occurredOn,
          amountBase: payment.amountBase,
        })),
    });
    const amount = financials[field];
    const current = totals.get(project.currency) ?? decimal("0");
    totals.set(project.currency, current.plus(decimal(amount)));
  }

  return [...totals.entries()]
    .map(([currency, amount]) => ({
      currency,
      amount: roundCurrency(amount),
    }))
    .filter((total) => decimal(total.amount).gt(0))
    .sort((left, right) => left.currency.localeCompare(right.currency));
}

export function dashboardMetrics(input: DashboardInput): DashboardMetrics {
  const month = input.today.slice(0, 7);
  const currentProjects = input.projects.filter(
    (project) => project.status === "active" || project.status === "paused",
  );
  const movementGroups = new Map<string, Payment[]>();
  for (const payment of input.payments) {
    const group = movementGroups.get(payment.projectId) ?? [];
    group.push(payment);
    movementGroups.set(payment.projectId, group);
  }

  const overdueProjects = currentProjects
    .filter(
      (project) => project.dueDate !== null && project.dueDate < input.today,
    )
    .sort((left, right) =>
      (left.dueDate ?? "").localeCompare(right.dueDate ?? ""),
    );
  const upcomingProjects = currentProjects
    .filter(
      (project) =>
        project.dueDate !== null &&
        project.dueDate >= input.today &&
        project.dueDate <= addDays(input.today, 7),
    )
    .sort((left, right) =>
      (left.dueDate ?? "").localeCompare(right.dueDate ?? ""),
    );

  const earnedBase = input.projects.reduce((total, project) => {
    const movements = movementGroups.get(project.id) ?? [];
    const earned = earningsByMonth(
      project,
      movements,
      input.statusHistory.filter((entry) => entry.projectId === project.id),
    ).get(month);
    return earned ? total.plus(decimal(earned)) : total;
  }, decimal("0"));

  const expensesBase = sum(
    input.expenses
      .filter((expense) => expense.incurredOn.slice(0, 7) === month)
      .map((expense) => expense.amountBase),
  );
  const collectedBase = signedBaseTotal(input.payments, month);
  const activeProjectCount = currentProjects.filter(
    (project) => project.status === "active",
  ).length;
  const pausedProjectCount = currentProjects.filter(
    (project) => project.status === "paused",
  ).length;

  return {
    month,
    baseCurrency: input.baseCurrency,
    activeProjectCount,
    pausedProjectCount,
    overdueProjects,
    upcomingProjects,
    collectedBase: roundCurrency(decimal(collectedBase)),
    earnedBase: roundCurrency(earnedBase),
    expensesBase: roundCurrency(expensesBase),
    marginBase: roundCurrency(earnedBase.minus(expensesBase)),
    outstandingByCurrency: totalsByCurrency(
      currentProjects,
      input.payments,
      "outstanding",
    ),
    dueToClientByCurrency: totalsByCurrency(
      currentProjects,
      input.payments,
      "dueToClient",
    ),
    pendingOccurrences: input.pendingOccurrences.length,
  };
}
