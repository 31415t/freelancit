import type {
  Payment,
  Project,
  StatusHistory,
} from "@/data/repositories/types";
import { decimal, roundCurrency } from "./money";
import { recognitionDate } from "./project-financials";

function addAmount(
  totals: Map<string, ReturnType<typeof decimal>>,
  month: string,
  amount: ReturnType<typeof decimal>,
): void {
  totals.set(month, (totals.get(month) ?? decimal("0")).plus(amount));
}

export function earningsByMonth(
  project: Project,
  movements: Payment[],
  history: StatusHistory[],
): Map<string, string> {
  const totals = new Map<string, ReturnType<typeof decimal>>();

  if (project.billingMode === "recurring") {
    for (const movement of movements) {
      if (movement.kind === "discount") continue;
      const signedAmount =
        movement.kind === "refund"
          ? decimal(movement.amountBase).neg()
          : decimal(movement.amountBase);
      addAmount(totals, movement.occurredOn.slice(0, 7), signedAmount);
    }
  } else if (project.status === "completed" && project.completedAt) {
    for (const movement of movements) {
      if (movement.kind === "discount") continue;
      const date = recognitionDate(movement, project.completedAt);
      const signedAmount =
        movement.kind === "refund"
          ? decimal(movement.amountBase).neg()
          : decimal(movement.amountBase);
      addAmount(totals, date.slice(0, 7), signedAmount);
    }
  } else if (project.status === "cancelled") {
    const cancellation = history
      .filter((entry) => entry.toStatus === "cancelled")
      .sort((left, right) => right.changedOn.localeCompare(left.changedOn))[0];
    if (cancellation) {
      addAmount(
        totals,
        cancellation.changedOn.slice(0, 7),
        decimal(project.retainedAmount).times(decimal(project.retainedFxRate)),
      );
    }
  }

  return new Map(
    [...totals.entries()].map(([month, amount]) => [
      month,
      roundCurrency(amount),
    ]),
  );
}
