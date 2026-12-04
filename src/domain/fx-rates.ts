import type { Expense, Payment, Project } from "@/data/repositories/types";

export function latestFxRates(
  payments: readonly Payment[],
  expenses: readonly Expense[],
  projects: readonly Project[],
  baseCurrency: string,
): Record<string, string> {
  const projectCurrencies = new Map(
    projects.map((project) => [project.id, project.currency]),
  );
  const datedRates = [
    ...payments.flatMap((payment) => {
      const currency = projectCurrencies.get(payment.projectId);
      return currency
        ? [{ currency, rate: payment.fxRate, date: payment.occurredOn }]
        : [];
    }),
    ...expenses.map((expense) => ({
      currency: expense.currency,
      rate: expense.fxRate,
      date: expense.incurredOn,
    })),
  ].sort((left, right) => left.date.localeCompare(right.date));
  const rates: Record<string, string> = { [baseCurrency]: "1" };
  for (const entry of datedRates) {
    rates[entry.currency] = entry.rate;
  }
  return rates;
}
