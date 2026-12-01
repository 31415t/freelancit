import { beforeEach, describe, expect, it } from "vitest";

import { createMockRepositories, resetMockState } from "./repositories";

describe("repositories mock", () => {
  beforeEach(() => {
    resetMockState();
  });

  it("charge des projets de tous les statuts et des devises mélangées", async () => {
    const db = createMockRepositories();
    const projects = await db.projects.list();

    expect(new Set(projects.map((project) => project.status))).toEqual(
      new Set(["active", "paused", "completed", "cancelled"]),
    );
    expect(projects.map((project) => project.currency)).toContain("HTG");
  });

  it("charge un projet personnel et un projet récurrent", async () => {
    const db = createMockRepositories();
    const projects = await db.projects.list();

    expect(
      projects.find((project) => project.id === "project-personal"),
    ).toBeDefined();
    expect(
      projects.find((project) => project.id === "project-recurring")
        ?.billingMode,
    ).toBe("recurring");
  });

  it("interdit un paiement sur le projet personnel", async () => {
    const db = createMockRepositories();

    await expect(
      db.payments.create({
        projectId: "project-personal",
        kind: "payment",
        amount: "100.00",
        fxRate: "1",
        occurredOn: "2026-12-01",
        note: null,
      }),
    ).rejects.toThrow("paiement");
  });

  it("empêche une date d'échéance antérieure au démarrage", async () => {
    const db = createMockRepositories();

    await expect(
      db.projects.create({
        clientId: "client-atlas",
        categoryId: "cat-web",
        templateId: null,
        name: "Projet test",
        status: "active",
        billingMode: "fixed",
        startDate: "2026-12-10",
        dueDate: "2026-12-01",
        completedAt: null,
        totalPrice: "100.00",
        currency: "USD",
        retainedAmount: "0.00",
        retainedFxRate: "1",
        deliverables: [],
      }),
    ).rejects.toThrow("échéance");
  });

  it("autorise un unique work_log par projet et par jour", async () => {
    const db = createMockRepositories();

    await db.workLogs.validateDay("project-active", "2026-12-01");
    const first = await db.workLogs.validateDay("project-active", "2026-12-01");
    const logs = await db.workLogs.listByProject("project-active");

    expect(first.workDate).toBe("2026-12-01");
    expect(logs.filter((log) => log.workDate === "2026-12-01")).toHaveLength(1);
  });

  it("confirme une dépense récurrente", async () => {
    const db = createMockRepositories();

    const occurrence = await db.recurring.confirm(
      "occurrence-expense",
      "2000.00",
    );

    expect(occurrence.status).toBe("confirmed");
    expect(occurrence.expenseId).not.toBeNull();
  });

  it("confirme un revenu récurrent comme paiement", async () => {
    const db = createMockRepositories();

    const occurrence = await db.recurring.confirm(
      "occurrence-income",
      "150.00",
    );

    expect(occurrence.status).toBe("confirmed");
    expect(occurrence.paymentId).not.toBeNull();
  });

  it("crée une catégorie unique", async () => {
    const db = createMockRepositories();
    const category = await db.categories.create({
      name: "Conseil",
      isDefault: false,
    });

    expect(category.name).toBe("Conseil");
    await expect(
      db.categories.create({ name: "Conseil", isDefault: false }),
    ).rejects.toThrow("existe déjà");
  });

  it("crée un modèle avec livrables", async () => {
    const db = createMockRepositories();
    const template = await db.templates.create({
      name: "Audit technique",
      categoryId: "cat-web",
      deliveryDays: 3,
      minPrice: "250.00",
      currency: "USD",
      deliverables: ["Audit", "Rapport"],
    });

    expect(template.deliverables).toEqual(["Audit", "Rapport"]);
  });

  it("crée un projet fixe vierge", async () => {
    const db = createMockRepositories();
    const project = await db.projects.create({
      clientId: "client-atlas",
      categoryId: "cat-web",
      templateId: null,
      name: "Nouveau projet",
      status: "active",
      billingMode: "fixed",
      startDate: "2026-12-01",
      dueDate: "2026-12-10",
      completedAt: null,
      totalPrice: "500.00",
      currency: "USD",
      retainedAmount: "0.00",
      retainedFxRate: "1",
      deliverables: [{ label: "Livraison", done: false }],
    });

    expect(project.name).toBe("Nouveau projet");
  });

  it("change le statut d'un projet", async () => {
    const db = createMockRepositories();
    const project = await db.projects.setStatus(
      "project-active",
      "completed",
      "2026-12-01",
    );

    expect(project.status).toBe("completed");
    expect(project.completedAt).toBe("2026-12-01");
  });

  it("ajoute puis retire une journée travaillée", async () => {
    const db = createMockRepositories();
    await db.workLogs.validateDay("project-active", "2026-12-01");

    expect(
      (await db.workLogs.listByProject("project-active")).filter(
        (log) => log.workDate === "2026-12-01",
      ),
    ).toHaveLength(1);

    await db.workLogs.remove("project-active", "2026-12-01");
    expect(
      (await db.workLogs.listByProject("project-active")).filter(
        (log) => log.workDate === "2026-12-01",
      ),
    ).toHaveLength(0);
  });

  it("enregistre ensemble l'avancement et les projets terminés", async () => {
    const db = createMockRepositories();
    const result = await db.dailyTracking.validate({
      workDate: "2026-12-01",
      workedProjectIds: ["project-active", "project-recurring"],
      completedProjectIds: ["project-active"],
    });

    expect(result).toEqual({ workedCount: 2, completedCount: 1 });
    expect(await db.projects.get("project-active")).toMatchObject({
      status: "completed",
      completedAt: "2026-12-01",
    });
    expect(
      (await db.workLogs.listByProject("project-active")).some(
        (log) => log.workDate === "2026-12-01",
      ),
    ).toBe(true);
    expect(
      (await db.statusHistory.listByProject("project-active")).at(-1),
    ).toMatchObject({ toStatus: "completed", changedOn: "2026-12-01" });
  });

  it("retire les journées décochées seulement à la validation", async () => {
    const db = createMockRepositories();
    await db.workLogs.upsert({
      projectId: "project-active",
      workDate: "2026-12-01",
      note: null,
    });

    const result = await db.dailyTracking.validate({
      workDate: "2026-12-01",
      workedProjectIds: [],
      completedProjectIds: [],
    });

    expect(result).toEqual({ workedCount: 0, completedCount: 0 });
    expect(
      (await db.workLogs.listByProject("project-active")).some(
        (log) => log.workDate === "2026-12-01",
      ),
    ).toBe(false);
  });

  it("ne fait aucun changement si la sélection contient un projet non actif", async () => {
    const db = createMockRepositories();

    await expect(
      db.dailyTracking.validate({
        workDate: "2026-12-01",
        workedProjectIds: ["project-active", "missing-project"],
        completedProjectIds: ["project-active"],
      }),
    ).rejects.toThrow("n'est plus actif");

    expect((await db.projects.get("project-active"))?.status).toBe("active");
    expect(
      (await db.workLogs.listByProject("project-active")).some(
        (log) => log.workDate === "2026-12-01",
      ),
    ).toBe(false);
  });

  it("modifie et supprime un mouvement financier", async () => {
    const db = createMockRepositories();
    const updated = await db.payments.update("payment-1", {
      projectId: "project-active",
      kind: "payment",
      amount: "350.00",
      fxRate: "1",
      occurredOn: "2026-11-20",
      note: "Acompte mis à jour",
    });
    expect(updated.amount).toBe("350.00");
    expect(updated.amountBase).toBe("350.00");

    await db.payments.remove("payment-1");
    expect(
      (await db.payments.list()).find(
        (movement) => movement.id === "payment-1",
      ),
    ).toBeUndefined();
  });

  it("refuse de déplacer un mouvement vers un projet personnel", async () => {
    const db = createMockRepositories();

    await expect(
      db.payments.update("payment-1", {
        projectId: "project-personal",
        kind: "payment",
        amount: "300.00",
        fxRate: "1",
        occurredOn: "2026-11-20",
        note: null,
      }),
    ).rejects.toThrow("projet personnel");
  });

  it("conserve un acompte à l'annulation", async () => {
    const db = createMockRepositories();
    const project = await db.projects.cancel(
      "project-active",
      "200.00",
      "1.25",
      "2026-12-01",
      null,
    );
    expect(project.status).toBe("cancelled");
    expect(project.retainedAmount).toBe("200.00");
    expect(project.retainedFxRate).toBe("1.25");
  });

  it("crée le remboursement et annule le projet comme une seule opération", async () => {
    const db = createMockRepositories();
    const project = await db.projects.cancel(
      "project-active",
      "200.00",
      "1.5",
      "2026-12-01",
      { amount: "100.00", fxRate: "1.5" },
    );
    const refund = (await db.payments.list()).find(
      (payment) =>
        payment.kind === "refund" && payment.projectId === project.id,
    );

    expect(project.status).toBe("cancelled");
    expect(project.retainedAmount).toBe("200.00");
    expect(refund).toMatchObject({ amount: "100.00", amountBase: "150.00" });
  });

  it("ne modifie rien si la répartition à l'annulation dépasse l'encaissement", async () => {
    const db = createMockRepositories();

    await expect(
      db.projects.cancel("project-active", "250.00", "1", "2026-12-01", {
        amount: "100.00",
        fxRate: "1",
      }),
    ).rejects.toThrow("encaissement net");

    expect((await db.projects.get("project-active"))?.status).toBe("active");
    expect(
      (await db.payments.list()).filter((payment) => payment.kind === "refund"),
    ).toHaveLength(1);
  });
});
