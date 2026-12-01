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
}

export interface CategoriesRepository {
  list(): Promise<Category[]>;
  create(
    input: Omit<Category, "id" | "userId" | "archivedAt">,
  ): Promise<Category>;
}

export interface ClientsRepository {
  list(): Promise<Client[]>;
  get(id: UUID): Promise<Client | null>;
  create(input: Omit<Client, "id" | "userId" | "archivedAt">): Promise<Client>;
}

export interface TemplatesRepository {
  list(): Promise<ProjectTemplate[]>;
  get(id: UUID): Promise<ProjectTemplate | null>;
  create(
    input: Omit<ProjectTemplate, "id" | "userId" | "archivedAt">,
  ): Promise<ProjectTemplate>;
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
  listByProject(projectId: UUID | null): Promise<Expense[]>;
  create(
    input: Omit<Expense, "id" | "userId" | "amountBase">,
  ): Promise<Expense>;
}

export interface RecurringRepository {
  listRules(): Promise<RecurringRule[]>;
  listOccurrences(
    status?: "pending" | "confirmed" | "skipped",
  ): Promise<RecurringOccurrence[]>;
  confirm(id: UUID, confirmedAmount: string): Promise<RecurringOccurrence>;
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
