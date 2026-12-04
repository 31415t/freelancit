"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/data";
import {
  occurrenceConfirmationSchema,
  recurringRuleSchema,
  type RecurringRuleInput,
} from "./schemas";

function normalizeRule(input: RecurringRuleInput) {
  return {
    ...input,
    projectId: input.projectId || null,
    amount: input.amount.replace(",", "."),
    endOn: input.endOn || null,
  };
}

function revalidateRecurringRoutes(projectId?: string | null) {
  revalidatePath("/finances");
  revalidatePath("/");
  revalidatePath("/stats");
  revalidatePath("/projets");
  if (projectId) revalidatePath(`/projets/${projectId}`);
}

export async function createRecurringRule(input: RecurringRuleInput) {
  const parsed = recurringRuleSchema.parse(input);
  const rule = await db.recurring.create(normalizeRule(parsed));
  revalidateRecurringRoutes(rule.projectId);
  return rule;
}

export async function updateRecurringRule(
  id: string,
  input: RecurringRuleInput,
) {
  const parsed = recurringRuleSchema.parse(input);
  const rule = await db.recurring.update(id, normalizeRule(parsed));
  revalidateRecurringRoutes(rule.projectId);
  return rule;
}

export async function setRecurringRuleActive(id: string, active: boolean) {
  const rule = (await db.recurring.listRules()).find((item) => item.id === id);
  if (!rule) throw new Error("Règle récurrente introuvable");
  await db.recurring.update(id, { ...rule, isActive: active });
  revalidateRecurringRoutes(rule.projectId);
}

export async function confirmRecurringOccurrence(
  id: string,
  input: { amount: string; fxRate: string },
) {
  const parsed = occurrenceConfirmationSchema.parse(input);
  const [occurrences, rules] = await Promise.all([
    db.recurring.listOccurrences(),
    db.recurring.listRules(),
  ]);
  const current = occurrences.find((item) => item.id === id);
  const rule = rules.find((item) => item.id === current?.ruleId);
  const occurrence = await db.recurring.confirm(
    id,
    parsed.amount.replace(",", "."),
    parsed.fxRate.replace(",", "."),
  );
  revalidateRecurringRoutes(rule?.projectId);
  return occurrence;
}

export async function skipRecurringOccurrence(id: string) {
  const occurrence = await db.recurring.skip(id);
  revalidateRecurringRoutes();
  return occurrence;
}
