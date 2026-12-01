import Big from "big.js";

export type DecimalValue = string;

export function decimal(value: DecimalValue): Big {
  return new Big(value);
}

export function sum(values: readonly DecimalValue[]): Big {
  return values.reduce(
    (total, value) => total.plus(decimal(value)),
    new Big(0),
  );
}

export function subtract(left: DecimalValue, right: DecimalValue): Big {
  return decimal(left).minus(decimal(right));
}

export function maxZero(value: Big): Big {
  return value.gte(0) ? value : new Big(0);
}

export function roundCurrency(value: Big): string {
  return value.round(2, Big.roundHalfUp).toFixed(2);
}
