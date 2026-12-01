import { describe, expect, it } from "vitest";

import { daysUntilDate, todayInTimezone } from "./dates";

describe("dates", () => {
  it("calculates due days across month and year boundaries", () => {
    expect(daysUntilDate("2027-01-02", "2026-12-31")).toBe(2);
    expect(daysUntilDate("2026-12-30", "2026-12-31")).toBe(-1);
    expect(daysUntilDate("2026-12-31", "2026-12-31")).toBe(0);
  });

  it("calculates today in the requested timezone", () => {
    expect(
      todayInTimezone(
        "America/Port-au-Prince",
        new Date("2026-12-01T02:00:00Z"),
      ),
    ).toBe("2026-11-30");
  });
});
