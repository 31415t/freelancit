import { describe, expect, it } from "vitest";

import Big from "big.js";

import { maxZero, roundCurrency, subtract, sum } from "./money";

describe("calcul décimal", () => {
  it("additionne plusieurs montants", () => {
    expect(sum(["10.10", "20.20"]).toFixed(2)).toBe("30.30");
  });

  it("soustrait deux montants", () => {
    expect(subtract("20.00", "7.50").toFixed(2)).toBe("12.50");
  });

  it("ramène une valeur négative à zéro", () => {
    expect(maxZero(new Big("-1")).toFixed()).toBe("0");
  });

  it("conserve une valeur positive", () => {
    expect(maxZero(new Big("1")).toFixed()).toBe("1");
  });

  it("arrondit au centime", () => {
    expect(roundCurrency(new Big("10.125"))).toBe("10.13");
  });
});
