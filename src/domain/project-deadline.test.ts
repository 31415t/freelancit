import { describe, expect, it } from "vitest";

import type { Project } from "@/data/repositories/types";
import { sortProjectsByDueDate } from "./project-deadline";

const project = (id: string, dueDate: string | null): Project => ({
  id,
  userId: "user-1",
  clientId: "client-1",
  categoryId: "category-1",
  templateId: null,
  name: id,
  status: "active",
  billingMode: "fixed",
  startDate: "2026-01-01",
  dueDate,
  completedAt: null,
  totalPrice: "100.00",
  currency: "USD",
  retainedAmount: "0.00",
  retainedFxRate: "1",
  deliverables: [],
  archivedAt: null,
});

describe("tri des projets par échéance", () => {
  it("ordonne les dates croissantes et garde les dates absentes en dernier", () => {
    const projects = [
      project("no-date", null),
      project("far", "2026-12-30"),
      project("soon", "2026-12-02"),
      project("today", "2026-12-01"),
    ];

    expect(sortProjectsByDueDate(projects).map(({ id }) => id)).toEqual([
      "today",
      "soon",
      "far",
      "no-date",
    ]);
    expect(projects[0]?.id).toBe("no-date");
  });

  it("préserve l'ordre relatif des projets aux échéances identiques", () => {
    const projects = [
      project("first", "2026-12-01"),
      project("second", "2026-12-01"),
    ];

    expect(sortProjectsByDueDate(projects).map(({ id }) => id)).toEqual([
      "first",
      "second",
    ]);
  });
});
