import { describe, expect, it } from "vitest";

import {
  canTransitionStatus,
  validateStatusTransition,
} from "./project-status";

describe("transitions de statut", () => {
  it("autorise actif vers terminé", () => {
    expect(canTransitionStatus("active", "completed")).toBe(true);
  });

  it("autorise actif vers en pause", () => {
    expect(canTransitionStatus("active", "paused")).toBe(true);
  });

  it("autorise annulé vers actif", () => {
    expect(canTransitionStatus("cancelled", "active")).toBe(true);
  });

  it("autorise en pause vers terminé", () => {
    expect(canTransitionStatus("paused", "completed")).toBe(true);
  });

  it("autorise la réouverture depuis terminé", () => {
    expect(canTransitionStatus("completed", "active")).toBe(true);
  });

  it("refuse une transition directe entre terminé et annulé", () => {
    expect(canTransitionStatus("completed", "cancelled")).toBe(false);
  });

  it("lève une erreur sur une transition interdite", () => {
    expect(() =>
      validateStatusTransition({
        from: "cancelled",
        to: "completed",
      }),
    ).toThrow();
  });
});
