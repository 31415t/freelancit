import { describe, expect, it } from "vitest";

import { validateCancellationAmounts } from "./project-cancellation";

describe("annulation de projet", () => {
  it("autorise une répartition qui ne dépasse pas l'encaissement net", () => {
    expect(() =>
      validateCancellationAmounts("100.00", "60.00", "40.00"),
    ).not.toThrow();
  });

  it("refuse de conserver et rembourser plus que l'encaissement net", () => {
    expect(() =>
      validateCancellationAmounts("100.00", "60.00", "40.01"),
    ).toThrow("ne peuvent dépasser l'encaissement net");
  });
});
