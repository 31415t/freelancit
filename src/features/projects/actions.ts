"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/data";
import { decimal } from "@/domain/money";
import { validateCancellationAmounts } from "@/domain/project-cancellation";
import type { ProjectStatus } from "@/data/repositories/types";
import { projectSchema, type ProjectInput } from "./schemas";
import { z } from "zod";

const projectIdsSchema = z
  .array(z.string().min(1))
  .max(500)
  .refine((ids) => new Set(ids).size === ids.length, {
    message: "Un projet ne peut apparaître qu'une seule fois",
  });

const dailyProgressSchema = z.object({
  workDate: z.string().date(),
  workedProjectIds: projectIdsSchema,
  completedProjectIds: projectIdsSchema,
});

const cancellationSchema = z.object({
  retainedAmount: z.string().regex(/^\d+(?:[.,]\d{1,2})?$/, "Montant invalide"),
  retainedFxRate: z
    .string()
    .regex(/^\d+(?:[.,]\d{1,8})?$/, "Taux invalide")
    .refine((value) => decimal(value.replace(",", ".")).gt(0), {
      message: "Le taux doit être supérieur à zéro",
    }),
  refundAmount: z
    .string()
    .regex(/^$|^\d+(?:[.,]\d{1,2})?$/, "Montant invalide"),
  refundFxRate: z
    .string()
    .regex(/^\d+(?:[.,]\d{1,8})?$/, "Taux invalide")
    .refine((value) => decimal(value.replace(",", ".")).gt(0), {
      message: "Le taux doit être supérieur à zéro",
    }),
  occurredOn: z.string().date(),
});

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
    retainedFxRate: "1",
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
  const parsed = z
    .object({
      projectId: z.string().min(1),
      status: z.enum(["active", "paused", "completed", "cancelled"]),
      changedOn: z.string().date(),
    })
    .parse({ projectId, status, changedOn });
  const project = await db.projects.setStatus(
    parsed.projectId,
    parsed.status,
    parsed.changedOn,
  );
  revalidatePath("/projets");
  revalidatePath(`/projets/${projectId}`);
  return project;
}

export async function validateDailyProgress(input: {
  workDate: string;
  workedProjectIds: string[];
  completedProjectIds: string[];
}) {
  const parsed = dailyProgressSchema.parse(input);
  const result = await db.dailyTracking.validate(parsed);
  revalidatePath("/");
  revalidatePath("/aujourdhui");
  revalidatePath("/projets");
  for (const projectId of parsed.completedProjectIds) {
    revalidatePath(`/projets/${projectId}`);
  }
  return result;
}

export async function cancelProject(
  projectId: string,
  retainedAmount: string,
  retainedFxRate: string,
  refundAmount: string,
  refundFxRate: string,
  occurredOn: string,
) {
  const parsed = cancellationSchema.parse({
    retainedAmount,
    retainedFxRate,
    refundAmount: refundAmount || "0",
    refundFxRate,
    occurredOn,
  });
  const project = await db.projects.get(projectId);
  if (!project) {
    throw new Error("Projet introuvable");
  }
  if (project.status !== "active" && project.status !== "paused") {
    throw new Error("Seul un projet actif ou en pause peut être annulé");
  }
  const client = await db.clients.get(project.clientId);
  if (!client) {
    throw new Error("Client introuvable");
  }
  if (client?.isSelf) {
    throw new Error(
      "Un projet personnel ne peut pas être annulé comme un projet client",
    );
  }

  const payments = await db.payments.listByProject(projectId);
  const collectedAmount = payments.reduce((total, payment) => {
    if (payment.kind === "discount") return total;
    return payment.kind === "refund"
      ? total.minus(decimal(payment.amount))
      : total.plus(decimal(payment.amount));
  }, decimal("0"));
  const normalizedRetained = parsed.retainedAmount.replace(",", ".");
  const normalizedRetainedFxRate = parsed.retainedFxRate.replace(",", ".");
  const normalizedRefund = parsed.refundAmount.replace(",", ".");
  validateCancellationAmounts(
    collectedAmount.toString(),
    normalizedRetained,
    normalizedRefund,
  );

  await db.projects.cancel(
    projectId,
    normalizedRetained,
    normalizedRetainedFxRate,
    parsed.occurredOn,
    decimal(normalizedRefund).gt(0)
      ? {
          amount: normalizedRefund,
          fxRate: parsed.refundFxRate.replace(",", "."),
        }
      : null,
  );
  revalidatePath("/finances");
  revalidatePath("/");
  revalidatePath("/projets");
  revalidatePath(`/projets/${projectId}`);
}
