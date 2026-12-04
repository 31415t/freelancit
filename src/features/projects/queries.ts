import { connection } from "next/server";

import { db } from "@/data";
import type { ProjectStatus } from "@/data/repositories/types";

export async function listProjects(status?: ProjectStatus) {
  await connection();
  return db.projects.list(status);
}

export async function getProject(id: string) {
  await connection();
  return db.projects.get(id);
}

export async function listProjectClients() {
  await connection();
  return db.clients.list();
}

export async function getProjectClient(clientId: string) {
  await connection();
  return db.clients.get(clientId);
}

export async function listProjectCategories() {
  await connection();
  return db.categories.list();
}

export async function listProjectTemplates() {
  await connection();
  return db.templates.list();
}

export async function listProjectPayments(projectId: string) {
  await connection();
  return db.payments.listByProject(projectId);
}

export async function listProjectExpenses(projectId: string) {
  await connection();
  return db.expenses.listByProject(projectId);
}

export async function listProjectWorkLogs(projectId: string) {
  await connection();
  return db.workLogs.listByProject(projectId);
}

export async function listProjectStatusHistory(projectId: string) {
  await connection();
  return db.statusHistory.listByProject(projectId);
}
