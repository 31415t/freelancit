import { decimal } from "./money";

export function validateCancellationAmounts(
  collectedAmount: string,
  retainedAmount: string,
  refundAmount: string,
): void {
  if (
    decimal(retainedAmount).lt(0) ||
    decimal(refundAmount).lt(0) ||
    decimal(retainedAmount).plus(decimal(refundAmount)).gt(collectedAmount)
  ) {
    throw new Error(
      "Le montant conservé et le remboursement ne peuvent dépasser l'encaissement net",
    );
  }
}
