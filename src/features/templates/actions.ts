"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/data";
import { templateSchema, type TemplateInput } from "./schemas";

export async function createTemplate(input: TemplateInput) {
  const parsed = templateSchema.parse(input);
  const template = await db.templates.create({
    name: parsed.name,
    categoryId: parsed.categoryId,
    deliveryDays: Number(parsed.deliveryDays),
    minPrice: parsed.minPrice.replace(",", "."),
    currency: parsed.currency,
    deliverables: parsed.deliverables
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean),
  });
  revalidatePath("/modeles");
  return template;
}

export async function updateTemplate(id: string, input: TemplateInput) {
  const parsed = templateSchema.parse(input);
  const template = await db.templates.update(id, {
    name: parsed.name,
    categoryId: parsed.categoryId,
    deliveryDays: Number(parsed.deliveryDays),
    minPrice: parsed.minPrice.replace(",", "."),
    currency: parsed.currency,
    deliverables: parsed.deliverables
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean),
  });
  revalidatePath("/modeles");
  revalidatePath("/projets");
  return template;
}

export async function setTemplateArchived(id: string, archived: boolean) {
  await db.templates.setArchived(
    id,
    archived ? new Date().toISOString().slice(0, 10) : null,
  );
  revalidatePath("/modeles");
  revalidatePath("/projets");
}
