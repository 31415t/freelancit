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
import { nextDueDate } from "../../domain/recurrences";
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
  RecurringOccurrence,
  RecurringRule,
  UUID,
  WorkLog,
} from "../repositories/types";
import { createFixtures, type MockState } from "./fixtures";

const dataDirectory = join(process.cwd(), ".data");
const isTestMode =
  process.env.NODE_ENV === "test" || process.env.PLAYWRIGHT_TEST === "true";
const stateFile = join(
  dataDirectory,
  isTestMode ? "pof-mock.test.json" : "pof-mock.json",
);

let state: MockState = loadState();

function loadState(): MockState {
  if (isTestMode) {
    return createFixtures();
  }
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
  if (isTestMode) return;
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
  function validateRecurringRule(
    input: Omit<RecurringRule, "id" | "userId">,
  ): void {
    if (
      !input.description.trim() ||
      new Big(input.amount).lte(0) ||
      !/^[A-Z]{3}$/.test(input.currency)
    ) {
      throw new Error("Les informations de la règle récurrente sont invalides");
    }
    if (input.endOn !== null && input.endOn < input.nextDueOn) {
      throw new Error("La fin ne peut précéder la prochaine échéance");
    }
    if (input.kind === "income") {
      if (input.projectId === null) {
        throw new Error("Une récurrence de revenu exige un projet");
      }
      const project = findProject(input.projectId);
      if (
        project.billingMode !== "recurring" ||
        project.currency !== input.currency ||
        findClient(project.clientId).isSelf
      ) {
        throw new Error("Le revenu doit viser un projet récurrent compatible");
      }
    } else if (input.projectId !== null) {
      findProject(input.projectId);
    }
  }

  function materializeDueOccurrences(): void {
    const today = new Date().toISOString().slice(0, 10);
    const pending: RecurringOccurrence[] = [];
    const nextDueDates = new Map<string, string>();

    for (const rule of state.recurringRules) {
      if (!rule.isActive) continue;
      let dueOn = rule.nextDueOn;
      let generated = 0;
      while (dueOn <= today && (rule.endOn === null || dueOn <= rule.endOn)) {
        if (
          !state.recurringOccurrences.some(
            (item) => item.ruleId === rule.id && item.dueOn === dueOn,
          )
        ) {
          pending.push({
            id: newId("occurrence"),
            userId: state.profile.id,
            ruleId: rule.id,
            dueOn,
            status: "pending",
            confirmedAmount: rule.amount,
            paymentId: null,
            expenseId: null,
          });
        }
        dueOn = nextDueDate(dueOn, rule.cycle);
        generated += 1;
        if (generated >= 500 && dueOn <= today) {
          throw new Error(
            "Trop d'échéances à générer; veuillez corriger la date de la règle",
          );
        }
      }
      nextDueDates.set(rule.id, dueOn);
    }

    const advanced = state.recurringRules.some(
      (rule) =>
        nextDueDates.get(rule.id) !== undefined &&
        nextDueDates.get(rule.id) !== rule.nextDueOn,
    );
    if (pending.length === 0 && !advanced) return;
    state.recurringOccurrences.push(...pending);
    for (const rule of state.recurringRules) {
      const nextDueOn = nextDueDates.get(rule.id);
      if (nextDueOn) {
        rule.nextDueOn = nextDueOn;
        if (rule.endOn !== null && nextDueOn > rule.endOn) {
          rule.isActive = false;
        }
      }
    }
    persist();
  }

  const auth: AuthRepository = {
    async getCurrentUser() {
      await simulateLatency();
      return state.profile;
    },
    async updateProfile(input) {
      await simulateLatency();
      if (
        input.baseCurrency !== state.profile.baseCurrency &&
        (state.payments.length > 0 || state.expenses.length > 0)
      ) {
        throw new Error(
          "La devise de base ne peut plus changer après la saisie de mouvements financiers",
        );
      }
      state.profile = { ...state.profile, ...input };
      persist();
      return { ...state.profile };
    },
  };

  const categories: CategoriesRepository = {
    async list(includeArchived = false) {
      await simulateLatency();
      return state.categories.filter(
        (item) => includeArchived || item.archivedAt === null,
      );
    },
    async create(input) {
      await simulateLatency();
      if (
        state.categories.some(
          (category) =>
            category.name.toLowerCase() === input.name.toLowerCase(),
        )
      ) {
        throw new Error("Cette catégorie existe déjà");
      }
      if (input.isDefault) {
        state.categories = state.categories.map((category) => ({
          ...category,
          isDefault: false,
        }));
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
    async update(id, input) {
      await simulateLatency();
      const category = state.categories.find((item) => item.id === id);
      if (!category || category.archivedAt !== null) {
        throw new Error("Catégorie introuvable");
      }
      if (
        state.categories.some(
          (item) =>
            item.id !== id &&
            item.name.toLowerCase() === input.name.toLowerCase(),
        )
      ) {
        throw new Error("Cette catégorie existe déjà");
      }
      if (
        !input.isDefault &&
        category.isDefault &&
        !state.categories.some(
          (item) =>
            item.id !== id && item.isDefault && item.archivedAt === null,
        )
      ) {
        throw new Error("Gardez au moins une catégorie par défaut");
      }
      if (input.isDefault) {
        state.categories = state.categories.map((item) => ({
          ...item,
          isDefault: item.id === id,
        }));
      } else {
        category.isDefault = false;
      }
      category.name = input.name;
      persist();
      return { ...category };
    },
    async setArchived(id, archivedAt) {
      await simulateLatency();
      const category = state.categories.find((item) => item.id === id);
      if (!category) throw new Error("Catégorie introuvable");
      if (archivedAt !== null && category.isDefault) {
        const replacement = state.categories.find(
          (item) =>
            item.id !== id && item.archivedAt === null && !item.isDefault,
        );
        if (!replacement) {
          throw new Error(
            "Définissez une autre catégorie par défaut avant l'archivage",
          );
        }
        replacement.isDefault = true;
        category.isDefault = false;
      }
      category.archivedAt = archivedAt;
      persist();
      return { ...category };
    },
  };

  const clients: ClientsRepository = {
    async list(includeArchived = false) {
      await simulateLatency();
      return state.clients.filter(
        (item) => includeArchived || item.archivedAt === null,
      );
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
    async update(id, input) {
      await simulateLatency();
      const client = state.clients.find((item) => item.id === id);
      if (!client || client.archivedAt !== null || client.isSelf) {
        throw new Error("Client introuvable ou non modifiable");
      }
      const duplicate = state.clients.some((item) => {
        if (item.id === id || item.type !== input.type) return false;
        return input.type === "person"
          ? item.firstName?.toLowerCase() === input.firstName?.toLowerCase() &&
              item.lastName?.toLowerCase() === input.lastName?.toLowerCase()
          : item.companyName?.toLowerCase() ===
              input.companyName?.toLowerCase();
      });
      if (duplicate) throw new Error("Ce client existe déjà");
      Object.assign(client, input);
      persist();
      return { ...client };
    },
    async setArchived(id, archivedAt) {
      await simulateLatency();
      const client = state.clients.find((item) => item.id === id);
      if (!client || client.isSelf) {
        throw new Error("Le client personnel ne peut pas être archivé");
      }
      client.archivedAt = archivedAt;
      persist();
      return { ...client };
    },
  };

  const templates: TemplatesRepository = {
    async list(includeArchived = false) {
      await simulateLatency();
      return state.templates.filter(
        (item) => includeArchived || item.archivedAt === null,
      );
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
            template.name.toLowerCase() === input.name.toLowerCase(),
        )
      ) {
        throw new Error("Ce modèle existe déjà");
      }
      if (
        !state.categories.some(
          (category) =>
            category.id === input.categoryId && category.archivedAt === null,
        )
      ) {
        throw new Error("La catégorie du modèle n'est pas disponible");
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
    async update(id, input) {
      await simulateLatency();
      const template = state.templates.find((item) => item.id === id);
      if (!template || template.archivedAt !== null) {
        throw new Error("Modèle introuvable");
      }
      if (
        state.templates.some(
          (item) =>
            item.id !== id &&
            item.name.toLowerCase() === input.name.toLowerCase(),
        )
      ) {
        throw new Error("Ce modèle existe déjà");
      }
      if (
        !state.categories.some(
          (item) =>
            item.id === input.categoryId &&
            (item.archivedAt === null || item.id === template.categoryId),
        )
      ) {
        throw new Error("La catégorie du modèle n'est pas disponible");
      }
      Object.assign(template, input);
      persist();
      return { ...template };
    },
    async setArchived(id, archivedAt) {
      await simulateLatency();
      const template = state.templates.find((item) => item.id === id);
      if (!template) throw new Error("Modèle introuvable");
      if (
        archivedAt === null &&
        state.templates.some(
          (item) =>
            item.id !== id &&
            item.archivedAt === null &&
            item.name.toLowerCase() === template.name.toLowerCase(),
        )
      ) {
        throw new Error("Un modèle actif porte déjà ce nom");
      }
      template.archivedAt = archivedAt;
      persist();
      return { ...template };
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
    async list() {
      await simulateLatency();
      return state.expenses;
    },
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
    async update(id, input) {
      await simulateLatency();
      const expense = state.expenses.find((item) => item.id === id);
      if (!expense) throw new Error("Dépense introuvable");
      if (input.projectId !== null) findProject(input.projectId);
      if (new Big(input.amount).lte(0) || new Big(input.fxRate).lte(0)) {
        throw new Error("Le montant et le taux doivent être supérieurs à zéro");
      }
      Object.assign(expense, input, {
        amountBase: amountBase(input.amount, input.fxRate),
      });
      persist();
      return { ...expense };
    },
    async remove(id) {
      await simulateLatency();
      if (!state.expenses.some((item) => item.id === id)) {
        throw new Error("Dépense introuvable");
      }
      state.expenses = state.expenses.filter((item) => item.id !== id);
      persist();
    },
  };

  const recurring: RecurringRepository = {
    async listRules() {
      await simulateLatency();
      return state.recurringRules;
    },
    async create(input) {
      await simulateLatency();
      validateRecurringRule(input);
      const created: RecurringRule = {
        ...input,
        id: newId("rule"),
        userId: state.profile.id,
      };
      state.recurringRules.push(created);
      persist();
      return { ...created };
    },
    async update(id, input) {
      await simulateLatency();
      validateRecurringRule(input);
      const rule = state.recurringRules.find((item) => item.id === id);
      if (!rule) throw new Error("Règle récurrente introuvable");
      Object.assign(rule, input);
      persist();
      return { ...rule };
    },
    async listOccurrences(status) {
      await simulateLatency();
      materializeDueOccurrences();
      return state.recurringOccurrences.filter(
        (item) => status === undefined || item.status === status,
      );
    },
    async confirm(id, confirmedAmount, fxRate) {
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
      if (new Big(fxRate).lte(0)) {
        throw new Error("Le taux doit être supérieur à zéro");
      }

      const rule = state.recurringRules.find(
        (item) => item.id === occurrence.ruleId,
      );
      if (!rule) {
        throw new Error("Règle récurrente introuvable");
      }

      let payment: Payment | null = null;
      let expense: Expense | null = null;
      if (rule.kind === "income") {
        if (rule.projectId === null) {
          throw new Error("Une récurrence de revenu exige un projet");
        }
        const project = findProject(rule.projectId);
        if (project.billingMode !== "recurring") {
          throw new Error("Le projet doit être récurrent");
        }
        if (project.currency !== rule.currency) {
          throw new Error("La devise de la règle doit correspondre au projet");
        }
        if (findClient(project.clientId).isSelf) {
          throw new Error(
            "Un projet personnel ne peut pas recevoir de paiement",
          );
        }
        payment = {
          id: newId("payment"),
          userId: state.profile.id,
          projectId: rule.projectId,
          kind: "payment",
          amount: confirmedAmount,
          fxRate,
          amountBase: amountBase(confirmedAmount, fxRate),
          occurredOn: occurrence.dueOn,
          note: rule.description,
        };
      } else {
        expense = {
          id: newId("expense"),
          userId: state.profile.id,
          projectId: rule.projectId,
          description: rule.description,
          amount: confirmedAmount,
          currency: rule.currency,
          fxRate,
          amountBase: amountBase(confirmedAmount, fxRate),
          incurredOn: occurrence.dueOn,
          recurringRuleId: rule.id,
        };
      }
      occurrence.confirmedAmount = confirmedAmount;
      occurrence.status = "confirmed";
      occurrence.paymentId = payment?.id ?? null;
      occurrence.expenseId = expense?.id ?? null;
      if (payment) state.payments.push(payment);
      if (expense) state.expenses.push(expense);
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
