import { describe, expect, it } from "vitest";

import type { Expense, Payment, Project } from "@/data/repositories/types";
import { latestFxRates } from "./fx-rates";

describe("latestFxRates", () => {
  it("uses the most recent rate for each currency and keeps base currency at one", () => {
    const projects = [
      { id: "usd", currency: "USD" },
      { id: "htg", currency: "HTG" },
    ] as Project[];
    const payments = [
      { projectId: "htg", fxRate: "0.007", occurredOn: "2026-01-01" },
      { projectId: "htg", fxRate: "0.008", occurredOn: "2026-02-01" },
    ] as Payment[];
    const expenses = [
      {
        currency: "HTG",
        fxRate: "0.009",
        incurredOn: "2026-03-01",
      },
    ] as Expense[];

    expect(latestFxRates(payments, expenses, projects, "USD")).toEqual({
      USD: "1",
      HTG: "0.009",
    });
  });
});
