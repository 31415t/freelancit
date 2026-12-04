import type {
  Category,
  Client,
  Expense,
  Payment,
  Profile,
  Project,
  ProjectStatus,
  ProjectTemplate,
  RecurrenceStatus,
  RecurringOccurrence,
  RecurringRule,
  StatusHistory,
  WorkLog,
} from "../repositories/types";

type Row = Record<string, unknown>;

function stringValue(row: Row, key: string): string {
  const value = row[key];
  if (typeof value !== "string") {
    throw new Error(`Donnée Supabase invalide : ${key}`);
  }
  return value;
}

function nullableString(row: Row, key: string): string | null {
  const value = row[key];
  if (value === null) return null;
  if (typeof value !== "string") {
    throw new Error(`Donnée Supabase invalide : ${key}`);
  }
  return value;
}

function numericString(row: Row, key: string): string {
  const value = row[key];
  if (typeof value !== "string" && typeof value !== "number") {
    throw new Error(`Donnée numérique Supabase invalide : ${key}`);
  }
  return String(value);
}

function nullableNumericString(row: Row, key: string): string | null {
  const value = row[key];
  if (value === null) return null;
  if (typeof value !== "string" && typeof value !== "number") {
    throw new Error(`Donnée numérique Supabase invalide : ${key}`);
  }
  return String(value);
}

function booleanValue(row: Row, key: string): boolean {
  const value = row[key];
  if (typeof value !== "boolean") {
    throw new Error(`Donnée Supabase invalide : ${key}`);
  }
  return value;
}

function stringArray(row: Row, key: string): string[] {
  const value = row[key];
  if (
    !Array.isArray(value) ||
    !value.every((item) => typeof item === "string")
  ) {
    throw new Error(`Liste Supabase invalide : ${key}`);
  }
  return value;
}

function projectStatus(value: unknown): ProjectStatus {
  if (
    value === "active" ||
    value === "paused" ||
    value === "completed" ||
    value === "cancelled"
  ) {
    return value;
  }
  throw new Error("Statut de projet Supabase invalide");
}

function deliverables(value: unknown): Project["deliverables"] {
  if (!Array.isArray(value)) {
    throw new Error("Liste de livrables Supabase invalide");
  }
  return value.map((item) => {
    if (
      typeof item !== "object" ||
      item === null ||
      !("label" in item) ||
      typeof item.label !== "string" ||
      !("done" in item) ||
      typeof item.done !== "boolean"
    ) {
      throw new Error("Livrable Supabase invalide");
    }
    return { label: item.label, done: item.done };
  });
}

export function mapProfile(row: Row): Profile {
  const role = stringValue(row, "role");
  if (role !== "freelancer" && role !== "client") {
    throw new Error("Rôle Supabase invalide");
  }
  return {
    id: stringValue(row, "id"),
    displayName: stringValue(row, "display_name"),
    baseCurrency: stringValue(row, "base_currency").trim(),
    timezone: stringValue(row, "timezone"),
    role,
  };
}

export function mapCategory(row: Row): Category {
  return {
    id: stringValue(row, "id"),
    userId: stringValue(row, "user_id"),
    name: stringValue(row, "name"),
    isDefault: booleanValue(row, "is_default"),
    archivedAt: nullableString(row, "archived_at"),
  };
}

export function mapClient(row: Row): Client {
  const type = stringValue(row, "type");
  if (type !== "person" && type !== "company") {
    throw new Error("Type de client Supabase invalide");
  }
  return {
    id: stringValue(row, "id"),
    userId: stringValue(row, "user_id"),
    type,
    firstName: nullableString(row, "first_name"),
    lastName: nullableString(row, "last_name"),
    companyName: nullableString(row, "company_name"),
    address: nullableString(row, "address"),
    phone: nullableString(row, "phone"),
    email: nullableString(row, "email"),
    isSelf: booleanValue(row, "is_self"),
    archivedAt: nullableString(row, "archived_at"),
  };
}

export function mapTemplate(row: Row): ProjectTemplate {
  return {
    id: stringValue(row, "id"),
    userId: stringValue(row, "user_id"),
    name: stringValue(row, "name"),
    categoryId: stringValue(row, "category_id"),
    deliveryDays: Number(row.delivery_days),
    minPrice: numericString(row, "min_price"),
    currency: stringValue(row, "currency").trim(),
    deliverables: stringArray(row, "deliverables"),
    archivedAt: nullableString(row, "archived_at"),
  };
}

export function mapProject(row: Row): Project {
  const billingMode = stringValue(row, "billing_mode");
  if (billingMode !== "fixed" && billingMode !== "recurring") {
    throw new Error("Mode de facturation Supabase invalide");
  }
  return {
    id: stringValue(row, "id"),
    userId: stringValue(row, "user_id"),
    clientId: stringValue(row, "client_id"),
    categoryId: stringValue(row, "category_id"),
    templateId: nullableString(row, "template_id"),
    name: stringValue(row, "name"),
    status: projectStatus(row.status),
    billingMode,
    startDate: stringValue(row, "start_date"),
    dueDate: nullableString(row, "due_date"),
    completedAt: nullableString(row, "completed_at"),
    totalPrice: nullableNumericString(row, "total_price"),
    currency: stringValue(row, "currency").trim(),
    retainedAmount: numericString(row, "retained_amount"),
    retainedFxRate: numericString(row, "retained_fx_rate"),
    deliverables: deliverables(row.deliverables),
    archivedAt: nullableString(row, "archived_at"),
  };
}

export function mapWorkLog(row: Row): WorkLog {
  return {
    id: stringValue(row, "id"),
    userId: stringValue(row, "user_id"),
    projectId: stringValue(row, "project_id"),
    workDate: stringValue(row, "work_date"),
    note: nullableString(row, "note"),
  };
}

export function mapStatusHistory(row: Row): StatusHistory {
  return {
    id: stringValue(row, "id"),
    userId: stringValue(row, "user_id"),
    projectId: stringValue(row, "project_id"),
    fromStatus:
      row.from_status === null ? null : projectStatus(row.from_status),
    toStatus: projectStatus(row.to_status),
    changedOn: stringValue(row, "changed_on"),
  };
}

export function mapPayment(row: Row): Payment {
  const kind = stringValue(row, "kind");
  if (kind !== "payment" && kind !== "refund" && kind !== "discount") {
    throw new Error("Type de mouvement Supabase invalide");
  }
  return {
    id: stringValue(row, "id"),
    userId: stringValue(row, "user_id"),
    projectId: stringValue(row, "project_id"),
    kind,
    amount: numericString(row, "amount"),
    fxRate: numericString(row, "fx_rate"),
    amountBase: numericString(row, "amount_base"),
    occurredOn: stringValue(row, "occurred_on"),
    note: nullableString(row, "note"),
  };
}

export function mapExpense(row: Row): Expense {
  return {
    id: stringValue(row, "id"),
    userId: stringValue(row, "user_id"),
    projectId: nullableString(row, "project_id"),
    description: stringValue(row, "description"),
    amount: numericString(row, "amount"),
    currency: stringValue(row, "currency").trim(),
    fxRate: numericString(row, "fx_rate"),
    amountBase: numericString(row, "amount_base"),
    incurredOn: stringValue(row, "incurred_on"),
    recurringRuleId: nullableString(row, "recurring_rule_id"),
  };
}

export function mapRecurringRule(row: Row): RecurringRule {
  const kind = stringValue(row, "kind");
  const cycle = stringValue(row, "cycle");
  if (kind !== "expense" && kind !== "income") {
    throw new Error("Règle récurrente Supabase invalide");
  }
  if (
    cycle !== "weekly" &&
    cycle !== "monthly" &&
    cycle !== "quarterly" &&
    cycle !== "yearly"
  ) {
    throw new Error("Règle récurrente Supabase invalide");
  }
  return {
    id: stringValue(row, "id"),
    userId: stringValue(row, "user_id"),
    kind,
    projectId: nullableString(row, "project_id"),
    description: stringValue(row, "description"),
    amount: numericString(row, "amount"),
    currency: stringValue(row, "currency").trim(),
    cycle,
    nextDueOn: stringValue(row, "next_due_on"),
    endOn: nullableString(row, "end_on"),
    isActive: booleanValue(row, "is_active"),
  };
}

export function mapOccurrence(row: Row): RecurringOccurrence {
  const status = stringValue(row, "status");
  if (status !== "pending" && status !== "confirmed" && status !== "skipped") {
    throw new Error("Statut d'échéance Supabase invalide");
  }
  return {
    id: stringValue(row, "id"),
    userId: stringValue(row, "user_id"),
    ruleId: stringValue(row, "rule_id"),
    dueOn: stringValue(row, "due_on"),
    status: status as RecurrenceStatus,
    confirmedAmount: nullableString(row, "confirmed_amount") ?? "",
    paymentId: nullableString(row, "payment_id"),
    expenseId: nullableString(row, "expense_id"),
  };
}
