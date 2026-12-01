import Big from "big.js";

import { decimal, maxZero, roundCurrency, sum } from "./money";

export type ProjectStatus = "active" | "paused" | "completed" | "cancelled";
export type BillingMode = "fixed" | "recurring";
export type PaymentKind = "payment" | "refund" | "discount";

export interface FinancialMovement {
  kind: PaymentKind;
  amount: string;
  fxRate: string;
  occurredOn: string;
  amountBase: string;
}

export interface ProjectFinancialInput {
  status: ProjectStatus;
  billingMode: BillingMode;
  totalPrice: string | null;
  retainedAmount: string;
  completedAt: string | null;
  movements: readonly FinancialMovement[];
}

export interface ProjectFinancials {
  netPrice: string;
  collected: string;
  earned: string;
  dueToClient: string;
  outstanding: string;
  lostRevenue: string;
}

export function discountTotal(movements: readonly FinancialMovement[]): Big {
  return sum(
    movements
      .filter((movement) => movement.kind === "discount")
      .map((movement) => movement.amount),
  );
}

export function netPrice(
  totalPrice: string | null,
  movements: readonly FinancialMovement[],
): string {
  if (totalPrice === null) {
    return "0.00";
  }

  return roundCurrency(decimal(totalPrice).minus(discountTotal(movements)));
}

export function collectedAmount(
  movements: readonly FinancialMovement[],
): string {
  const payments = sum(
    movements
      .filter((movement) => movement.kind === "payment")
      .map((movement) => movement.amount),
  );
  const refunds = sum(
    movements
      .filter((movement) => movement.kind === "refund")
      .map((movement) => movement.amount),
  );

  return roundCurrency(payments.minus(refunds));
}

export function earnedAmount(project: ProjectFinancialInput): string {
  if (project.billingMode === "recurring") {
    return collectedAmount(project.movements);
  }

  if (project.status === "completed") {
    return collectedAmount(project.movements);
  }

  if (project.status === "cancelled") {
    return roundCurrency(decimal(project.retainedAmount));
  }

  return "0.00";
}

export function dueToClient(project: ProjectFinancialInput): string {
  if (project.status === "active" || project.status === "paused") {
    return collectedAmount(project.movements);
  }

  return "0.00";
}

export function outstandingAmount(project: ProjectFinancialInput): string {
  if (project.status === "cancelled") {
    return "0.00";
  }

  return roundCurrency(
    maxZero(
      decimal(netPrice(project.totalPrice, project.movements)).minus(
        decimal(collectedAmount(project.movements)),
      ),
    ),
  );
}

export function lostRevenue(project: ProjectFinancialInput): string {
  if (project.status !== "cancelled") {
    return "0.00";
  }

  return roundCurrency(
    maxZero(
      decimal(netPrice(project.totalPrice, project.movements)).minus(
        decimal(project.retainedAmount),
      ),
    ),
  );
}

export function projectFinancials(
  project: ProjectFinancialInput,
): ProjectFinancials {
  return {
    netPrice: netPrice(project.totalPrice, project.movements),
    collected: collectedAmount(project.movements),
    earned: earnedAmount(project),
    dueToClient: dueToClient(project),
    outstanding: outstandingAmount(project),
    lostRevenue: lostRevenue(project),
  };
}

export function recognitionBaseAmount(movement: FinancialMovement): string {
  return movement.kind === "discount" ? "0.00" : movement.amountBase;
}

export function recognitionDate(
  movement: FinancialMovement,
  completedAt: string,
): string {
  return movement.occurredOn > completedAt ? movement.occurredOn : completedAt;
}

export function earnedInMonth(
  movements: readonly FinancialMovement[],
  completedAt: string,
  month: string,
): string {
  const monthlyTotal = movements.reduce((total, movement) => {
    if (recognitionDate(movement, completedAt).slice(0, 7) !== month) {
      return total;
    }

    const signedAmount =
      movement.kind === "refund"
        ? decimal(recognitionBaseAmount(movement)).neg()
        : decimal(recognitionBaseAmount(movement));
    return total.plus(signedAmount);
  }, decimal("0"));

  return roundCurrency(monthlyTotal);
}
