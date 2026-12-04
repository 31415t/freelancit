import { describe, expect, it } from "vitest";

import { mapOccurrence, mapProject, mapProfile } from "./mappers";

describe("mappers Supabase", () => {
  it("convertit les valeurs SQL d'un projet en valeurs de domaine", () => {
    expect(
      mapProject({
        id: "project-1",
        user_id: "user-1",
        client_id: "client-1",
        category_id: "category-1",
        template_id: null,
        name: "Site vitrine",
        status: "active",
        billing_mode: "fixed",
        start_date: "2026-12-01",
        due_date: null,
        completed_at: null,
        total_price: "125.50",
        currency: "USD",
        retained_amount: "0.00",
        retained_fx_rate: "1.00000000",
        deliverables: [{ label: "Mise en ligne", done: false }],
        archived_at: null,
      }),
    ).toMatchObject({
      id: "project-1",
      totalPrice: "125.50",
      currency: "USD",
      retainedFxRate: "1.00000000",
      deliverables: [{ label: "Mise en ligne", done: false }],
      archivedAt: null,
    });
  });

  it("convertit le prix numérique d'un projet retourné comme nombre JSON", () => {
    expect(
      mapProject({
        id: "project-1",
        user_id: "user-1",
        client_id: "client-1",
        category_id: "category-1",
        template_id: null,
        name: "Site vitrine",
        status: "active",
        billing_mode: "fixed",
        start_date: "2026-12-01",
        due_date: null,
        completed_at: null,
        total_price: 125.5,
        currency: "USD",
        retained_amount: "0.00",
        retained_fx_rate: "1",
        deliverables: [],
        archived_at: null,
      }).totalPrice,
    ).toBe("125.5");
  });

  it("normalise les valeurs nulles et les devises CHAR du profil", () => {
    expect(
      mapProfile({
        id: "user-1",
        display_name: "Freelance",
        base_currency: "USD ",
        timezone: "America/Port-au-Prince",
        role: "freelancer",
      }),
    ).toMatchObject({ baseCurrency: "USD", role: "freelancer" });

    expect(
      mapOccurrence({
        id: "occurrence-1",
        user_id: "user-1",
        rule_id: "rule-1",
        due_on: "2026-12-01",
        status: "pending",
        confirmed_amount: null,
        payment_id: null,
        expense_id: null,
      }).confirmedAmount,
    ).toBe("");
  });

  it("refuse des livrables incompatibles avec le contrat du domaine", () => {
    expect(() =>
      mapProject({
        id: "project-1",
        user_id: "user-1",
        client_id: "client-1",
        category_id: "category-1",
        template_id: null,
        name: "Site vitrine",
        status: "active",
        billing_mode: "fixed",
        start_date: "2026-12-01",
        due_date: null,
        completed_at: null,
        total_price: "125.50",
        currency: "USD",
        retained_amount: "0.00",
        retained_fx_rate: "1",
        deliverables: [{ label: "Mise en ligne", done: "non" }],
        archived_at: null,
      }),
    ).toThrow("Livrable Supabase invalide");
  });
});
