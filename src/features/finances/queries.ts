import { connection } from "next/server";

import { db } from "@/data";
import { latestFxRates } from "@/domain/fx-rates";

export async function getLatestFxRates() {
  await connection();
  const [profile, projects, payments, expenses] = await Promise.all([
    db.auth.getCurrentUser(),
    db.projects.list(),
    db.payments.list(),
    db.expenses.list(),
  ]);
  return latestFxRates(payments, expenses, projects, profile.baseCurrency);
}

export async function listExpenses() {
  await connection();
  return db.expenses.list();
}

export async function listRecurringRules() {
  await connection();
  return db.recurring.listRules();
}

export async function listRecurringOccurrences() {
  await connection();
  return db.recurring.listOccurrences();
}
