"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/data";
import type { ProjectStatus } from "@/data/repositories/types";
import { projectSchema, type ProjectInput } from "./schemas";

export async function createProject(input: ProjectInput) {
  const parsed = projectSchema.parse(input);
  const project = await db.projects.create({
    clientId: parsed.clientId,
    categoryId: parsed.categoryId,
    templateId: parsed.templateId || null,
    name: parsed.name,
    status: "active",
    billingMode: parsed.billingMode,
    startDate: parsed.startDate,
    dueDate: parsed.billingMode === "recurring" ? null : parsed.dueDate || null,
    completedAt: null,
    totalPrice:
      parsed.billingMode === "fixed"
        ? (parsed.totalPrice?.replace(",", ".") ?? null)
        : null,
    currency: parsed.currency,
    retainedAmount: "0.00",
    deliverables: parsed.deliverables
      .split("\n")
      .map((label) => ({ label: label.trim(), done: false }))
      .filter((deliverable) => deliverable.label),
  });
  revalidatePath("/projets");
  return project;
}

export async function setProjectStatus(
  projectId: string,
  status: ProjectStatus,
  changedOn: string,
) {
  const project = await db.projects.setStatus(projectId, status, changedOn);
  revalidatePath("/projets");
  revalidatePath(`/projets/${projectId}`);
  return project;
}

export async function toggleWorkLog(
  projectId: string,
  workDate: string,
  worked: boolean,
) {
  if (worked) {
    await db.workLogs.upsert({
      projectId,
      workDate,
      note: null,
    });
  } else {
    await db.workLogs.remove(projectId, workDate);
  }
  revalidatePath("/");
  revalidatePath(`/projets/${projectId}`);
}

export async function cancelProject(
  projectId: string,
  retainedAmount: string,
  refundAmount: string,
  occurredOn: string,
) {
  await db.projects.setStatus(projectId, "cancelled", occurredOn);
  await db.projects.setRetainedAmount(projectId, retainedAmount);
  if (Number(refundAmount) > 0) {
    await db.payments.create({
      projectId,
      kind: "refund",
      amount: refundAmount,
      fxRate: "1",
      occurredOn,
      note: "Remboursement à l'annulation",
    });
  }
  revalidatePath("/finances");
  revalidatePath("/projets");
  revalidatePath(`/projets/${projectId}`);
}
