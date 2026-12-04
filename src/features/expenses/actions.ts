"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/data";
import { expenseSchema, type ExpenseInput } from "./schemas";

function normalizedInput(input: ExpenseInput) {
  return {
    projectId: input.projectId || null,
    description: input.description.trim(),
    amount: input.amount.replace(",", "."),
    currency: input.currency,
    fxRate: input.fxRate.replace(",", "."),
    incurredOn: input.incurredOn,
    recurringRuleId: null,
  };
}

function revalidateExpenseRoutes(projectId: string | null) {
  revalidatePath("/finances");
  revalidatePath("/");
  revalidatePath("/stats");
  revalidatePath("/projets");
  if (projectId) revalidatePath(`/projets/${projectId}`);
}

export async function createExpense(input: ExpenseInput) {
  const parsed = expenseSchema.parse(input);
  const expense = await db.expenses.create(normalizedInput(parsed));
  revalidateExpenseRoutes(expense.projectId);
  return expense;
}

export async function updateExpense(id: string, input: ExpenseInput) {
  const parsed = expenseSchema.parse(input);
  const existing = (await db.expenses.list()).find((item) => item.id === id);
  if (!existing) throw new Error("Dépense introuvable");
  const expense = await db.expenses.update(id, {
    ...normalizedInput(parsed),
    recurringRuleId: existing.recurringRuleId,
  });
  revalidateExpenseRoutes(existing.projectId);
  revalidateExpenseRoutes(expense.projectId);
  return expense;
}

export async function removeExpense(id: string) {
  const existing = (await db.expenses.list()).find((item) => item.id === id);
  if (!existing) throw new Error("Dépense introuvable");
  await db.expenses.remove(id);
  revalidateExpenseRoutes(existing.projectId);
}
