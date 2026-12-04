import type {
  Category,
  Client,
  Expense,
  Payment,
  Profile,
  Project,
  ProjectTemplate,
  ProjectStatus,
  RecurringOccurrence,
  RecurringRule,
  StatusHistory,
  UUID,
  WorkLog,
} from "./types";

export interface AuthRepository {
  getCurrentUser(): Promise<Profile>;
  updateProfile(
    input: Pick<Profile, "displayName" | "baseCurrency" | "timezone">,
  ): Promise<Profile>;
}

export interface CategoriesRepository {
  list(includeArchived?: boolean): Promise<Category[]>;
  create(
    input: Omit<Category, "id" | "userId" | "archivedAt">,
  ): Promise<Category>;
  update(
    id: UUID,
    input: Pick<Category, "name" | "isDefault">,
  ): Promise<Category>;
  setArchived(id: UUID, archivedAt: string | null): Promise<Category>;
}

export interface ClientsRepository {
  list(includeArchived?: boolean): Promise<Client[]>;
  get(id: UUID): Promise<Client | null>;
  create(input: Omit<Client, "id" | "userId" | "archivedAt">): Promise<Client>;
  update(
    id: UUID,
    input: Omit<Client, "id" | "userId" | "archivedAt" | "isSelf">,
  ): Promise<Client>;
  setArchived(id: UUID, archivedAt: string | null): Promise<Client>;
}

export interface TemplatesRepository {
  list(includeArchived?: boolean): Promise<ProjectTemplate[]>;
  get(id: UUID): Promise<ProjectTemplate | null>;
  create(
    input: Omit<ProjectTemplate, "id" | "userId" | "archivedAt">,
  ): Promise<ProjectTemplate>;
  update(
    id: UUID,
    input: Omit<ProjectTemplate, "id" | "userId" | "archivedAt">,
  ): Promise<ProjectTemplate>;
  setArchived(id: UUID, archivedAt: string | null): Promise<ProjectTemplate>;
}

export interface ProjectsRepository {
  list(status?: ProjectStatus): Promise<Project[]>;
  get(id: UUID): Promise<Project | null>;
  create(
    input: Omit<Project, "id" | "userId" | "archivedAt">,
  ): Promise<Project>;
  setStatus(
    id: UUID,
    status: ProjectStatus,
    changedOn: string,
  ): Promise<Project>;
  cancel(
    id: UUID,
    retainedAmount: string,
    retainedFxRate: string,
    changedOn: string,
    refund: { amount: string; fxRate: string } | null,
  ): Promise<Project>;
}

export interface WorkLogsRepository {
  listByProject(projectId: UUID): Promise<WorkLog[]>;
  upsert(input: Omit<WorkLog, "id" | "userId">): Promise<WorkLog>;
  validateDay(projectId: UUID, workDate: string): Promise<WorkLog>;
  remove(projectId: UUID, workDate: string): Promise<void>;
}

export interface StatusHistoryRepository {
  listByProject(projectId: UUID): Promise<StatusHistory[]>;
}

export interface DailyTrackingRepository {
  validate(input: {
    workDate: string;
    workedProjectIds: UUID[];
    completedProjectIds: UUID[];
  }): Promise<{ workedCount: number; completedCount: number }>;
}

export interface PaymentsRepository {
  listByProject(projectId: UUID): Promise<Payment[]>;
  list(): Promise<Payment[]>;
  create(
    input: Omit<Payment, "id" | "userId" | "amountBase">,
  ): Promise<Payment>;
  update(
    id: UUID,
    input: Omit<Payment, "id" | "userId" | "amountBase">,
  ): Promise<Payment>;
  remove(id: UUID): Promise<void>;
}

export interface ExpensesRepository {
  list(): Promise<Expense[]>;
  listByProject(projectId: UUID | null): Promise<Expense[]>;
  create(
    input: Omit<Expense, "id" | "userId" | "amountBase">,
  ): Promise<Expense>;
  update(
    id: UUID,
    input: Omit<Expense, "id" | "userId" | "amountBase">,
  ): Promise<Expense>;
  remove(id: UUID): Promise<void>;
}

export interface RecurringRepository {
  listRules(): Promise<RecurringRule[]>;
  create(input: Omit<RecurringRule, "id" | "userId">): Promise<RecurringRule>;
  update(
    id: UUID,
    input: Omit<RecurringRule, "id" | "userId">,
  ): Promise<RecurringRule>;
  listOccurrences(
    status?: "pending" | "confirmed" | "skipped",
  ): Promise<RecurringOccurrence[]>;
  confirm(
    id: UUID,
    confirmedAmount: string,
    fxRate: string,
  ): Promise<RecurringOccurrence>;
  skip(id: UUID): Promise<RecurringOccurrence>;
}

export interface Repositories {
  auth: AuthRepository;
  categories: CategoriesRepository;
  clients: ClientsRepository;
  templates: TemplatesRepository;
  projects: ProjectsRepository;
  workLogs: WorkLogsRepository;
  statusHistory: StatusHistoryRepository;
  dailyTracking: DailyTrackingRepository;
  payments: PaymentsRepository;
  expenses: ExpensesRepository;
  recurring: RecurringRepository;
}
