import { describe, expect, it } from "vitest";

import { globalMargin, projectMargin } from "./margins";

describe("marges", () => {
  it("retranche les dépenses du projet", () => {
    expect(projectMargin("600.00", ["25.50", "10.00"])).toBe("564.50");
  });

  it("retranche aussi les charges générales", () => {
    expect(globalMargin("600.00", ["25.50"], ["100.00", "20.25"])).toBe(
      "454.25",
    );
  });

  it("autorise une marge négative", () => {
    expect(projectMargin("50.00", ["75.00"])).toBe("-25.00");
  });
});
