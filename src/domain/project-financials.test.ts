import { describe, expect, it } from "vitest";

import {
  collectedAmount,
  earnedAmount,
  lostRevenue,
  netPrice,
  outstandingAmount,
  projectFinancials,
  dueToClient,
  earnedInMonth,
  recognitionBaseAmount,
  recognitionDate,
  type FinancialMovement,
  type ProjectFinancialInput,
} from "./project-financials";

const movement = (
  kind: FinancialMovement["kind"],
  amount: string,
  occurredOn = "2026-11-15",
): FinancialMovement => ({
  kind,
  amount,
  fxRate: "1",
  occurredOn,
  amountBase: amount,
});

describe("calculs financiers fixes", () => {
  it("retourne un prix nul pour un projet récurrent", () => {
    expect(netPrice(null, [])).toBe("0.00");
  });

  it("calcule le dû pour un projet en pause", () => {
    expect(
      dueToClient({
        status: "paused",
        billingMode: "fixed",
        totalPrice: "100.00",
        retainedAmount: "0.00",
        completedAt: null,
        movements: [movement("payment", "30.00")],
      }),
    ).toBe("30.00");
  });

  it("ne retourne aucun dû après livraison", () => {
    expect(
      dueToClient({
        status: "completed",
        billingMode: "fixed",
        totalPrice: "100.00",
        retainedAmount: "0.00",
        completedAt: "2026-11-20",
        movements: [],
      }),
    ).toBe("0.00");
  });

  it("n'applique pas la perte de revenu hors annulation", () => {
    expect(
      lostRevenue({
        status: "completed",
        billingMode: "fixed",
        totalPrice: "100.00",
        retainedAmount: "0.00",
        completedAt: "2026-11-20",
        movements: [],
      }),
    ).toBe("0.00");
  });

  it("ignore un rabais dans la reconnaissance mensuelle", () => {
    expect(recognitionBaseAmount(movement("discount", "5.00"))).toBe("0.00");
  });

  it("choisit la livraison si elle est postérieure au paiement", () => {
    expect(
      recognitionDate(movement("payment", "60.00", "2026-11-15"), "2026-11-20"),
    ).toBe("2026-11-20");
  });
  it("calcule le prix net après rabais", () => {
    expect(netPrice("100.00", [movement("discount", "12.50")])).toBe("87.50");
  });

  it("soustrait les remboursements de l'encaissement", () => {
    expect(
      collectedAmount([
        movement("payment", "60.00"),
        movement("refund", "10.00"),
      ]),
    ).toBe("50.00");
  });

  it("ne gagne rien pendant un projet actif", () => {
    const project: ProjectFinancialInput = {
      status: "active",
      billingMode: "fixed",
      totalPrice: "100.00",
      retainedAmount: "0.00",
      completedAt: null,
      movements: [movement("payment", "60.00")],
    };

    expect(earnedAmount(project)).toBe("0.00");
    expect(dueToClient(project)).toBe("60.00");
    expect(outstandingAmount(project)).toBe("40.00");
  });

  it("reconnaît l'encaissement à la livraison", () => {
    const project: ProjectFinancialInput = {
      status: "completed",
      billingMode: "fixed",
      totalPrice: "100.00",
      retainedAmount: "0.00",
      completedAt: "2026-11-20",
      movements: [movement("payment", "60.00")],
    };

    expect(earnedAmount(project)).toBe("60.00");
  });

  it("conserve le montant retenu à l'annulation", () => {
    const project: ProjectFinancialInput = {
      status: "cancelled",
      billingMode: "fixed",
      totalPrice: "100.00",
      retainedAmount: "25.00",
      completedAt: null,
      movements: [movement("payment", "60.00"), movement("refund", "35.00")],
    };

    expect(projectFinancials(project)).toMatchObject({
      collected: "25.00",
      earned: "25.00",
      outstanding: "0.00",
      lostRevenue: "75.00",
    });
  });

  it("perd le reste du prix net à l'annulation", () => {
    expect(
      lostRevenue({
        status: "cancelled",
        billingMode: "fixed",
        totalPrice: "100.00",
        retainedAmount: "25.00",
        completedAt: null,
        movements: [],
      }),
    ).toBe("75.00");
  });

  it("gagne immédiatement chaque paiement récurrent", () => {
    const project: ProjectFinancialInput = {
      status: "active",
      billingMode: "recurring",
      totalPrice: null,
      retainedAmount: "0.00",
      completedAt: null,
      movements: [movement("payment", "120.00")],
    };

    expect(earnedAmount(project)).toBe("120.00");
  });

  it("reconnaît un mouvement terminé au mois maximal entre paiement et livraison", () => {
    expect(
      earnedInMonth(
        [
          movement("payment", "60.00", "2026-11-15"),
          movement("refund", "10.00", "2026-12-05"),
        ],
        "2026-11-20",
        "2026-12",
      ),
    ).toBe("-10.00");
  });
});
