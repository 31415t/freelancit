export type UUID = string;
export type ISODate = string;
export type ProjectStatus = "active" | "paused" | "completed" | "cancelled";
export type BillingMode = "fixed" | "recurring";
export type PaymentKind = "payment" | "refund" | "discount";
export type RecurrenceCycle = "weekly" | "monthly" | "quarterly" | "yearly";
export type RecurrenceStatus = "pending" | "confirmed" | "skipped";

export interface Profile {
  id: UUID;
  displayName: string;
  baseCurrency: string;
  timezone: string;
  role: "freelancer" | "client";
}

export interface Category {
  id: UUID;
  userId: UUID;
  name: string;
  isDefault: boolean;
  archivedAt: ISODate | null;
}

export interface Client {
  id: UUID;
  userId: UUID;
  type: "person" | "company";
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  isSelf: boolean;
  archivedAt: ISODate | null;
}

export interface ProjectTemplate {
  id: UUID;
  userId: UUID;
  name: string;
  categoryId: UUID;
  deliveryDays: number;
  minPrice: string;
  currency: string;
  deliverables: string[];
  archivedAt: ISODate | null;
}

export interface Deliverable {
  label: string;
  done: boolean;
}

export interface Project {
  id: UUID;
  userId: UUID;
  clientId: UUID;
  categoryId: UUID;
  templateId: UUID | null;
  name: string;
  status: ProjectStatus;
  billingMode: BillingMode;
  startDate: ISODate;
  dueDate: ISODate | null;
  completedAt: ISODate | null;
  totalPrice: string | null;
  currency: string;
  retainedAmount: string;
  retainedFxRate: string;
  deliverables: Deliverable[];
  archivedAt: ISODate | null;
}

export interface WorkLog {
  id: UUID;
  userId: UUID;
  projectId: UUID;
  workDate: ISODate;
  note: string | null;
}

export interface StatusHistory {
  id: UUID;
  userId: UUID;
  projectId: UUID;
  fromStatus: ProjectStatus | null;
  toStatus: ProjectStatus;
  changedOn: ISODate;
}

export interface Payment {
  id: UUID;
  userId: UUID;
  projectId: UUID;
  kind: PaymentKind;
  amount: string;
  fxRate: string;
  amountBase: string;
  occurredOn: ISODate;
  note: string | null;
}

export interface Expense {
  id: UUID;
  userId: UUID;
  projectId: UUID | null;
  description: string;
  amount: string;
  currency: string;
  fxRate: string;
  amountBase: string;
  incurredOn: ISODate;
  recurringRuleId: UUID | null;
}

export interface RecurringRule {
  id: UUID;
  userId: UUID;
  kind: "expense" | "income";
  projectId: UUID | null;
  description: string;
  amount: string;
  currency: string;
  cycle: RecurrenceCycle;
  nextDueOn: ISODate;
  endOn: ISODate | null;
  isActive: boolean;
}

export interface RecurringOccurrence {
  id: UUID;
  userId: UUID;
  ruleId: UUID;
  dueOn: ISODate;
  status: RecurrenceStatus;
  confirmedAmount: string;
  paymentId: UUID | null;
  expenseId: UUID | null;
}
