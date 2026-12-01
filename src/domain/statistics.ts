import type {
  Category,
  Client,
  Expense,
  Payment,
  Project,
  StatusHistory,
  WorkLog,
} from "@/data/repositories/types";
import { decimal, roundCurrency } from "./money";
import { earningsByMonth } from "./earnings";

export interface StatisticsInput {
  baseCurrency: string;
  projects: Project[];
  clients: Client[];
  categories: Category[];
  payments: Payment[];
  expenses: Expense[];
  workLogs: WorkLog[];
  statusHistory: StatusHistory[];
}

export interface StatisticsGroup {
  id: string;
  name: string;
  earnedBase: string;
  expensesBase: string;
  marginBase: string;
  workDays: number;
}

export interface ProjectStatistics extends StatisticsGroup {
  status: Project["status"];
  clientName: string;
  categoryName: string;
  marginPerDayBase: string | null;
}

export interface MonthlyStatistics {
  month: string;
  earnedBase: string;
  expensesBase: string;
  marginBase: string;
}

export interface StatisticsReport {
  baseCurrency: string;
  totalEarnedBase: string;
  totalExpensesBase: string;
  totalMarginBase: string;
  projects: ProjectStatistics[];
  categories: StatisticsGroup[];
  clients: StatisticsGroup[];
  months: MonthlyStatistics[];
}

interface Aggregate {
  earned: ReturnType<typeof decimal>;
  expenses: ReturnType<typeof decimal>;
  workDays: number;
}

function createAggregate(): Aggregate {
  return {
    earned: decimal("0"),
    expenses: decimal("0"),
    workDays: 0,
  };
}

function clientName(client: Client | undefined): string {
  if (!client) return "Client archivé";
  if (client.type === "company") return client.companyName ?? "Entreprise";
  return [client.firstName, client.lastName].filter(Boolean).join(" ");
}

function toStatisticsGroup(
  id: string,
  name: string,
  aggregate: Aggregate,
): StatisticsGroup {
  return {
    id,
    name,
    earnedBase: roundCurrency(aggregate.earned),
    expensesBase: roundCurrency(aggregate.expenses),
    marginBase: roundCurrency(aggregate.earned.minus(aggregate.expenses)),
    workDays: aggregate.workDays,
  };
}

export function buildStatistics(input: StatisticsInput): StatisticsReport {
  const clientsById = new Map(
    input.clients.map((client) => [client.id, client]),
  );
  const categoriesById = new Map(
    input.categories.map((category) => [category.id, category]),
  );
  const paymentsByProject = new Map<string, Payment[]>();
  const historyByProject = new Map<string, StatusHistory[]>();
  const expensesByProject = new Map<string, Expense[]>();
  const workLogsByProject = new Map<string, WorkLog[]>();

  for (const payment of input.payments) {
    const items = paymentsByProject.get(payment.projectId) ?? [];
    items.push(payment);
    paymentsByProject.set(payment.projectId, items);
  }
  for (const history of input.statusHistory) {
    const items = historyByProject.get(history.projectId) ?? [];
    items.push(history);
    historyByProject.set(history.projectId, items);
  }
  for (const expense of input.expenses) {
    if (expense.projectId === null) continue;
    const items = expensesByProject.get(expense.projectId) ?? [];
    items.push(expense);
    expensesByProject.set(expense.projectId, items);
  }
  for (const workLog of input.workLogs) {
    const items = workLogsByProject.get(workLog.projectId) ?? [];
    items.push(workLog);
    workLogsByProject.set(workLog.projectId, items);
  }

  const categoryAggregates = new Map<string, Aggregate>();
  const clientAggregates = new Map<string, Aggregate>();
  const monthAggregates = new Map<string, Aggregate>();
  const projectRows: ProjectStatistics[] = [];

  for (const project of input.projects) {
    const projectClient = clientsById.get(project.clientId);
    const earnings = projectClient?.isSelf
      ? new Map<string, string>()
      : earningsByMonth(
          project,
          paymentsByProject.get(project.id) ?? [],
          historyByProject.get(project.id) ?? [],
        );
    const earned = [...earnings.values()].reduce(
      (total, amount) => total.plus(decimal(amount)),
      decimal("0"),
    );
    const projectExpenses = expensesByProject.get(project.id) ?? [];
    const expenses = projectExpenses.reduce(
      (total, expense) => total.plus(decimal(expense.amountBase)),
      decimal("0"),
    );
    const workDays = workLogsByProject.get(project.id)?.length ?? 0;
    const margin = earned.minus(expenses);
    const categoryName =
      categoriesById.get(project.categoryId)?.name ?? "Catégorie archivée";
    const name = clientName(projectClient);
    const projectRow: ProjectStatistics = {
      id: project.id,
      name: project.name,
      status: project.status,
      clientName: name,
      categoryName,
      earnedBase: roundCurrency(earned),
      expensesBase: roundCurrency(expenses),
      marginBase: roundCurrency(margin),
      workDays,
      marginPerDayBase:
        workDays === 0 ? null : roundCurrency(margin.div(workDays)),
    };
    projectRows.push(projectRow);

    const categoryAggregate =
      categoryAggregates.get(project.categoryId) ?? createAggregate();
    categoryAggregate.earned = categoryAggregate.earned.plus(earned);
    categoryAggregate.expenses = categoryAggregate.expenses.plus(expenses);
    categoryAggregate.workDays += workDays;
    categoryAggregates.set(project.categoryId, categoryAggregate);

    const clientAggregate =
      clientAggregates.get(project.clientId) ?? createAggregate();
    clientAggregate.earned = clientAggregate.earned.plus(earned);
    clientAggregate.expenses = clientAggregate.expenses.plus(expenses);
    clientAggregate.workDays += workDays;
    clientAggregates.set(project.clientId, clientAggregate);

    for (const [month, amount] of earnings) {
      const aggregate = monthAggregates.get(month) ?? createAggregate();
      aggregate.earned = aggregate.earned.plus(decimal(amount));
      monthAggregates.set(month, aggregate);
    }
    for (const expense of projectExpenses) {
      const month = expense.incurredOn.slice(0, 7);
      const aggregate = monthAggregates.get(month) ?? createAggregate();
      aggregate.expenses = aggregate.expenses.plus(decimal(expense.amountBase));
      monthAggregates.set(month, aggregate);
    }
  }

  const generalExpenses = input.expenses.filter(
    (expense) => expense.projectId === null,
  );
  for (const expense of generalExpenses) {
    const month = expense.incurredOn.slice(0, 7);
    const aggregate = monthAggregates.get(month) ?? createAggregate();
    aggregate.expenses = aggregate.expenses.plus(decimal(expense.amountBase));
    monthAggregates.set(month, aggregate);
  }

  const totalEarned = projectRows.reduce(
    (total, project) => total.plus(decimal(project.earnedBase)),
    decimal("0"),
  );
  const totalExpenses = input.expenses.reduce(
    (total, expense) => total.plus(decimal(expense.amountBase)),
    decimal("0"),
  );

  return {
    baseCurrency: input.baseCurrency,
    totalEarnedBase: roundCurrency(totalEarned),
    totalExpensesBase: roundCurrency(totalExpenses),
    totalMarginBase: roundCurrency(totalEarned.minus(totalExpenses)),
    projects: projectRows.sort((left, right) =>
      left.name.localeCompare(right.name),
    ),
    categories: [...categoryAggregates.entries()]
      .map(([id, aggregate]) =>
        toStatisticsGroup(
          id,
          categoriesById.get(id)?.name ?? "Catégorie archivée",
          aggregate,
        ),
      )
      .sort((left, right) => left.name.localeCompare(right.name)),
    clients: [...clientAggregates.entries()]
      .map(([id, aggregate]) =>
        toStatisticsGroup(id, clientName(clientsById.get(id)), aggregate),
      )
      .sort((left, right) => left.name.localeCompare(right.name)),
    months: [...monthAggregates.entries()]
      .map(([month, aggregate]) => ({
        month,
        earnedBase: roundCurrency(aggregate.earned),
        expensesBase: roundCurrency(aggregate.expenses),
        marginBase: roundCurrency(aggregate.earned.minus(aggregate.expenses)),
      }))
      .sort((left, right) => left.month.localeCompare(right.month)),
  };
}
