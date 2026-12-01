"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/data";
import { movementSchema, type MovementInput } from "./schemas";

export async function createMovement(input: MovementInput) {
  const parsed = movementSchema.parse(input);
  const movement = await db.payments.create({
    projectId: parsed.projectId,
    kind: parsed.kind,
    amount: parsed.amount.replace(",", "."),
    fxRate: parsed.fxRate.replace(",", "."),
    occurredOn: parsed.occurredOn,
    note: parsed.note || null,
  });
  revalidatePath("/finances");
  revalidatePath("/");
  revalidatePath(`/projets/${parsed.projectId}`);
  return movement;
}

export async function updateMovement(id: string, input: MovementInput) {
  const parsed = movementSchema.parse(input);
  const existing = (await db.payments.list()).find(
    (movement) => movement.id === id,
  );
  if (!existing) {
    throw new Error("Mouvement introuvable");
  }

  const movement = await db.payments.update(id, {
    projectId: parsed.projectId,
    kind: parsed.kind,
    amount: parsed.amount.replace(",", "."),
    fxRate: parsed.fxRate.replace(",", "."),
    occurredOn: parsed.occurredOn,
    note: parsed.note || null,
  });
  revalidatePath("/finances");
  revalidatePath("/");
  revalidatePath(`/projets/${existing.projectId}`);
  revalidatePath(`/projets/${parsed.projectId}`);
  return movement;
}

export async function removeMovement(id: string) {
  const existing = (await db.payments.list()).find(
    (movement) => movement.id === id,
  );
  if (!existing) {
    throw new Error("Mouvement introuvable");
  }
  await db.payments.remove(id);
  revalidatePath("/finances");
  revalidatePath("/");
  revalidatePath(`/projets/${existing.projectId}`);
}
