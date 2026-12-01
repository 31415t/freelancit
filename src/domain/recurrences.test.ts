import { describe, expect, it } from "vitest";

import { nextDueDate } from "./recurrences";

describe("récurrences", () => {
  it("avance une échéance hebdomadaire", () => {
    expect(nextDueDate("2026-12-01", "weekly")).toBe("2026-12-08");
  });

  it("avance une échéance mensuelle", () => {
    expect(nextDueDate("2026-01-31", "monthly")).toBe("2026-02-28");
  });

  it("avance une échéance trimestrielle", () => {
    expect(nextDueDate("2026-10-31", "quarterly")).toBe("2027-01-31");
  });

  it("avance une échéance annuelle", () => {
    expect(nextDueDate("2028-02-29", "yearly")).toBe("2029-02-28");
  });

  it("refuse une date invalide", () => {
    expect(() => nextDueDate("pas-une-date", "monthly")).toThrow();
  });
});
