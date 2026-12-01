import { roundCurrency } from "./money";

import { decimal } from "./money";

export function projectMargin(
  earnedBase: string,
  projectExpensesBase: readonly string[],
): string {
  const expenseTotal = projectExpensesBase.reduce(
    (total, amount) => total.plus(decimal(amount)),
    decimal("0"),
  );
  return roundCurrency(decimal(earnedBase).minus(expenseTotal));
}

export function globalMargin(
  earnedBase: string,
  projectExpensesBase: readonly string[],
  generalExpensesBase: readonly string[],
): string {
  const expenses = [...projectExpensesBase, ...generalExpensesBase];
  return projectMargin(earnedBase, expenses);
}
