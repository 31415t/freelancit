import Big from "big.js";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

import { validateStatusTransition } from "../../domain/project-status";
import { env } from "../../lib/env";

import type {
  Repositories,
  AuthRepository,
  CategoriesRepository,
  ClientsRepository,
  DailyTrackingRepository,
  ExpensesRepository,
  PaymentsRepository,
  ProjectsRepository,
  RecurringRepository,
  StatusHistoryRepository,
  TemplatesRepository,
  WorkLogsRepository,
} from "../repositories/contracts";
import type {
  Expense,
  Payment,
  Project,
  ProjectStatus,
  UUID,
  WorkLog,
} from "../repositories/types";
import { createFixtures, type MockState } from "./fixtures";

const dataDirectory = join(process.cwd(), ".data");
const stateFile = join(dataDirectory, "pof-mock.json");

let state: MockState = loadState();

function loadState(): MockState {
  if (existsSync(stateFile)) {
    const savedState = JSON.parse(readFileSync(stateFile, "utf8")) as MockState;
    return {
      ...savedState,
      projects: savedState.projects.map((project) => ({
        ...project,
        retainedFxRate: project.retainedFxRate ?? "1",
      })),
    };
  }
  return createFixtures();
}

function persist(): void {
  mkdirSync(dataDirectory, { recursive: true });
  writeFileSync(stateFile, JSON.stringify(state, null, 2), "utf8");
}

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

async function simulateLatency(): Promise<void> {
  const minimum = env.NEXT_PUBLIC_MOCK_LATENCY_MIN_MS;
  const maximum = Math.max(minimum, env.NEXT_PUBLIC_MOCK_LATENCY_MAX_MS);
  const delay =
    minimum === maximum
      ? minimum
      : minimum + Math.floor(Math.random() * (maximum - minimum + 1));
  await new Promise((resolve) => setTimeout(resolve, delay));

  if (env.NEXT_PUBLIC_MOCK_ERRORS === "true" && Math.random() < 0.05) {
    throw new Error("Erreur simulée du dépôt mock");
  }
}

function findProject(projectId: UUID): Project {
  const project = state.projects.find((item) => item.id === projectId);
  if (!project) {
    throw new Error("Projet introuvable");
  }
  return project;
}

function findClient(clientId: UUID) {
  const client = state.clients.find((item) => item.id === clientId);
  if (!client) {
    throw new Error("Client introuvable");
  }
  return client;
}

function amountBase(amount: string, fxRate: string): string {
  return new Big(amount).times(new Big(fxRate)).round(2).toFixed(2);
}

export function resetMockState(): void {
  state = createFixtures();
  if (existsSync(stateFile)) {
    unlinkSync(stateFile);
  }
  persist();
}

export function createMockRepositories(): Repositories {
  const auth: AuthRepository = {
    async getCurrentUser() {
      await simulateLatency();
      return state.profile;
    },
  };

  const categories: CategoriesRepository = {
    async list() {
      await simulateLatency();
      return state.categories.filter((item) => item.archivedAt === null);
    },
    async create(input) {
      await simulateLatency();
      if (
        state.categories.some(
          (category) =>
            category.archivedAt === null &&
            category.name.toLowerCase() === input.name.toLowerCase(),
        )
      ) {
        throw new Error("Cette catégorie existe déjà");
      }
      const created = {
        ...input,
        id: newId("category"),
        userId: state.profile.id,
        archivedAt: null,
      };
      state.categories.push(created);
      persist();
      return created;
    },
  };

  const clients: ClientsRepository = {
    async list() {
      await simulateLatency();
      return state.clients.filter((item) => item.archivedAt === null);
    },
    async get(id) {
      await simulateLatency();
      return state.clients.find((item) => item.id === id) ?? null;
    },
    async create(input) {
      await simulateLatency();
      const duplicate =
        input.type === "person"
          ? state.clients.some(
              (client) =>
                client.type === "person" &&
                client.firstName === input.firstName &&
                client.lastName === input.lastName,
            )
          : state.clients.some(
              (client) => client.companyName === input.companyName,
            );
      if (duplicate) {
        throw new Error("Ce client existe déjà");
      }

      if (input.isSelf) {
        if (state.clients.some((client) => client.isSelf)) {
          throw new Error("Un seul client personnel est autorisé");
        }
        if (input.type !== "person") {
          throw new Error("Le client personnel doit être une personne");
        }
      }

      const client = {
        ...input,
        id: newId("client"),
        userId: state.profile.id,
        archivedAt: null,
      };
      state.clients.push(client);
      persist();
      return client;
    },
  };

  const templates: TemplatesRepository = {
    async list() {
      await simulateLatency();
      return state.templates.filter((item) => item.archivedAt === null);
    },
    async get(id) {
      await simulateLatency();
      return state.templates.find((item) => item.id === id) ?? null;
    },
    async create(input) {
      await simulateLatency();
      if (
        state.templates.some(
          (template) =>
            template.archivedAt === null &&
            template.name.toLowerCase() === input.name.toLowerCase(),
        )
      ) {
        throw new Error("Ce modèle existe déjà");
      }
      const created = {
        ...input,
        id: newId("template"),
        userId: state.profile.id,
        archivedAt: null,
      };
      state.templates.push(created);
      persist();
      return created;
    },
  };

  const projects: ProjectsRepository = {
    async list(status) {
      await simulateLatency();
      return state.projects.filter(
        (project) =>
          project.archivedAt === null &&
          (status === undefined || project.status === status),
      );
    },
    async get(id) {
      await simulateLatency();
      return state.projects.find((item) => item.id === id) ?? null;
    },
    async create(input) {
      await simulateLatency();
      if (input.dueDate !== null && input.dueDate < input.startDate) {
        throw new Error("La date d'échéance précède la date de début");
      }
      if (
        input.billingMode === "fixed" &&
        (input.totalPrice === null || new Big(input.totalPrice).lt(0))
      ) {
        throw new Error("Un projet fixe nécessite un prix positif");
      }
      if (input.billingMode === "recurring" && input.totalPrice !== null) {
        throw new Error("Un projet récurrent ne doit pas avoir de prix fixe");
      }

      const created: Project = {
        ...input,
        id: newId("project"),
        userId: state.profile.id,
        archivedAt: null,
      };
      state.projects.push(created);
      persist();
      return created;
    },
    async setStatus(id, status: ProjectStatus, changedOn) {
      await simulateLatency();
      const project = findProject(id);
      validateStatusTransition({ from: project.status, to: status });

      if (status === "completed") {
        project.completedAt = changedOn;
      } else if (status !== "cancelled") {
        project.completedAt = null;
      }
      const previousStatus = project.status;
      project.status = status;
      state.statusHistory.push({
        id: newId("status"),
        userId: state.profile.id,
        projectId: id,
        fromStatus: previousStatus,
        toStatus: status,
        changedOn,
      });
      persist();
      return { ...project };
    },
    async cancel(id, retainedAmount, retainedFxRate, changedOn, refund) {
      await simulateLatency();
      const project = findProject(id);
      if (project.status !== "active" && project.status !== "paused") {
        throw new Error("Seul un projet actif ou en pause peut être annulé");
      }
      if (new Big(retainedAmount).lt(0) || new Big(retainedFxRate).lte(0)) {
        throw new Error("Le montant retenu et son taux doivent être valides");
      }
      const client = findClient(project.clientId);
      if (client.isSelf) {
        throw new Error("Un projet personnel ne peut pas être annulé");
      }
      const netCollected = state.payments
        .filter((payment) => payment.projectId === id)
        .reduce((total, payment) => {
          if (payment.kind === "discount") return total;
          return payment.kind === "refund"
            ? total.minus(new Big(payment.amount))
            : total.plus(new Big(payment.amount));
        }, new Big(0));
      const refundAmount = refund ? new Big(refund.amount) : new Big(0);
      if (
        (refund && (refundAmount.lte(0) || new Big(refund.fxRate).lte(0))) ||
        new Big(retainedAmount).plus(refundAmount).gt(netCollected)
      ) {
        throw new Error(
          "Le montant conservé et le remboursement ne peuvent dépasser l'encaissement net",
        );
      }

      const previousStatus = project.status;
      project.status = "cancelled";
      project.completedAt = null;
      project.retainedAmount = retainedAmount;
      project.retainedFxRate = retainedFxRate;
      state.statusHistory.push({
        id: newId("status"),
        userId: state.profile.id,
        projectId: id,
        fromStatus: previousStatus,
        toStatus: "cancelled",
        changedOn,
      });
      if (refund) {
        state.payments.push({
          id: newId("payment"),
          userId: state.profile.id,
          projectId: id,
          kind: "refund",
          amount: refund.amount,
          fxRate: refund.fxRate,
          amountBase: amountBase(refund.amount, refund.fxRate),
          occurredOn: changedOn,
          note: "Remboursement à l'annulation",
        });
      }
      persist();
      return { ...project };
    },
  };

  const workLogs: WorkLogsRepository = {
    async listByProject(projectId) {
      await simulateLatency();
      return state.workLogs.filter((item) => item.projectId === projectId);
    },
    async upsert(input) {
      await simulateLatency();
      findProject(input.projectId);
      const existing = state.workLogs.find(
        (item) =>
          item.projectId === input.projectId &&
          item.workDate === input.workDate,
      );
      if (existing) {
        existing.note = input.note;
        persist();
        return { ...existing };
      }
      const created: WorkLog = {
        ...input,
        id: newId("work"),
        userId: state.profile.id,
      };
      state.workLogs.push(created);
      persist();
      return created;
    },
    async validateDay(projectId, workDate) {
      return workLogs.upsert({ projectId, workDate, note: null });
    },
    async remove(projectId, workDate) {
      await simulateLatency();
      state.workLogs = state.workLogs.filter(
        (item) => !(item.projectId === projectId && item.workDate === workDate),
      );
      persist();
    },
  };

  const statusHistory: StatusHistoryRepository = {
    async listByProject(projectId) {
      await simulateLatency();
      return state.statusHistory.filter((item) => item.projectId === projectId);
    },
  };

  const dailyTracking: DailyTrackingRepository = {
    async validate({ workDate, workedProjectIds, completedProjectIds }) {
      await simulateLatency();
      const activeProjects = state.projects.filter(
        (project) => project.archivedAt === null && project.status === "active",
      );
      const activeIds = new Set(activeProjects.map((project) => project.id));
      const workedIds = new Set(workedProjectIds);
      const completedIds = new Set(completedProjectIds);

      if (
        workedIds.size !== workedProjectIds.length ||
        completedIds.size !== completedProjectIds.length
      ) {
        throw new Error("Un projet ne peut apparaître qu'une seule fois");
      }
      if (
        [...workedIds, ...completedIds].some((id) => !activeIds.has(id)) ||
        [...completedIds].some((id) => !workedIds.has(id))
      ) {
        throw new Error("La sélection contient un projet qui n'est plus actif");
      }
      for (const projectId of completedIds) {
        validateStatusTransition({
          from: findProject(projectId).status,
          to: "completed",
        });
      }

      for (const projectId of completedIds) {
        const project = findProject(projectId);
        project.status = "completed";
        project.completedAt = workDate;
        state.statusHistory.push({
          id: newId("status"),
          userId: state.profile.id,
          projectId,
          fromStatus: "active",
          toStatus: "completed",
          changedOn: workDate,
        });
      }

      state.workLogs = state.workLogs.filter(
        (log) =>
          log.workDate !== workDate ||
          !activeIds.has(log.projectId) ||
          workedIds.has(log.projectId),
      );
      for (const projectId of workedIds) {
        const existing = state.workLogs.find(
          (log) => log.projectId === projectId && log.workDate === workDate,
        );
        if (!existing) {
          state.workLogs.push({
            id: newId("work"),
            userId: state.profile.id,
            projectId,
            workDate,
            note: null,
          });
        }
      }

      persist();
      return {
        workedCount: workedIds.size,
        completedCount: completedIds.size,
      };
    },
  };

  const payments: PaymentsRepository = {
    async list() {
      await simulateLatency();
      return state.payments;
    },
    async listByProject(projectId) {
      await simulateLatency();
      return state.payments.filter((item) => item.projectId === projectId);
    },
    async create(input) {
      await simulateLatency();
      const project = findProject(input.projectId);
      const client = findClient(project.clientId);
      if (client.isSelf) {
        throw new Error("Un projet personnel ne peut pas recevoir de paiement");
      }
      if (new Big(input.amount).lte(0) || new Big(input.fxRate).lte(0)) {
        throw new Error("Le montant et le taux doivent être supérieurs à zéro");
      }

      const created: Payment = {
        ...input,
        id: newId("payment"),
        userId: state.profile.id,
        amountBase: amountBase(input.amount, input.fxRate),
      };
      state.payments.push(created);
      persist();
      return created;
    },
    async update(id, input) {
      await simulateLatency();
      const payment = state.payments.find((item) => item.id === id);
      if (!payment) throw new Error("Mouvement introuvable");
      if (new Big(input.amount).lte(0) || new Big(input.fxRate).lte(0)) {
        throw new Error("Le montant et le taux doivent être supérieurs à zéro");
      }
      const project = findProject(input.projectId);
      if (findClient(project.clientId).isSelf) {
        throw new Error("Un projet personnel ne peut pas recevoir de paiement");
      }
      Object.assign(payment, input, {
        amountBase: amountBase(input.amount, input.fxRate),
      });
      persist();
      return { ...payment };
    },
    async remove(id) {
      await simulateLatency();
      state.payments = state.payments.filter((item) => item.id !== id);
      persist();
    },
  };

  const expenses: ExpensesRepository = {
    async listByProject(projectId) {
      await simulateLatency();
      return state.expenses.filter((item) => item.projectId === projectId);
    },
    async create(input) {
      await simulateLatency();
      if (input.projectId !== null) {
        findProject(input.projectId);
      }
      if (new Big(input.amount).lte(0)) {
        throw new Error("Le montant doit être supérieur à zéro");
      }
      const created: Expense = {
        ...input,
        id: newId("expense"),
        userId: state.profile.id,
        amountBase: amountBase(input.amount, input.fxRate),
      };
      state.expenses.push(created);
      persist();
      return created;
    },
  };

  const recurring: RecurringRepository = {
    async listRules() {
      await simulateLatency();
      return state.recurringRules;
    },
    async listOccurrences(status) {
      await simulateLatency();
      return state.recurringOccurrences.filter(
        (item) => status === undefined || item.status === status,
      );
    },
    async confirm(id, confirmedAmount) {
      await simulateLatency();
      const occurrence = state.recurringOccurrences.find(
        (item) => item.id === id,
      );
      if (!occurrence) {
        throw new Error("Échéance introuvable");
      }
      if (occurrence.status !== "pending") {
        throw new Error("Cette échéance a déjà été traitée");
      }
      if (new Big(confirmedAmount).lte(0)) {
        throw new Error("Le montant confirmé doit être supérieur à zéro");
      }

      const rule = state.recurringRules.find(
        (item) => item.id === occurrence.ruleId,
      );
      if (!rule) {
        throw new Error("Règle récurrente introuvable");
      }

      occurrence.confirmedAmount = confirmedAmount;
      occurrence.status = "confirmed";
      if (rule.kind === "income") {
        if (rule.projectId === null) {
          throw new Error("Une récurrence de revenu exige un projet");
        }
        const project = findProject(rule.projectId);
        if (project.billingMode !== "recurring") {
          throw new Error("Le projet doit être récurrent");
        }
        const payment = await payments.create({
          projectId: rule.projectId,
          kind: "payment",
          amount: confirmedAmount,
          fxRate: "1",
          occurredOn: occurrence.dueOn,
          note: rule.description,
        });
        occurrence.paymentId = payment.id;
      } else {
        const expense = await expenses.create({
          projectId: rule.projectId,
          description: rule.description,
          amount: confirmedAmount,
          currency: rule.currency,
          fxRate: "1",
          incurredOn: occurrence.dueOn,
          recurringRuleId: rule.id,
        });
        occurrence.expenseId = expense.id;
      }
      persist();
      return { ...occurrence };
    },
    async skip(id) {
      await simulateLatency();
      const occurrence = state.recurringOccurrences.find(
        (item) => item.id === id,
      );
      if (!occurrence) {
        throw new Error("Échéance introuvable");
      }
      if (occurrence.status !== "pending") {
        throw new Error("Cette échéance a déjà été traitée");
      }
      occurrence.status = "skipped";
      persist();
      return { ...occurrence };
    },
  };

  return {
    auth,
    categories,
    clients,
    templates,
    projects,
    workLogs,
    statusHistory,
    dailyTracking,
    payments,
    expenses,
    recurring,
  };
}
