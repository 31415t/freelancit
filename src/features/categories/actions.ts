"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/data";
import { categorySchema, type CategoryInput } from "./schemas";

export async function createCategory(input: CategoryInput) {
  const parsed = categorySchema.parse(input);
  const category = await db.categories.create(parsed);
  revalidatePath("/modeles");
  revalidatePath("/clients");
  return category;
}

export async function updateCategory(id: string, input: CategoryInput) {
  const parsed = categorySchema.parse(input);
  const category = await db.categories.update(id, parsed);
  revalidatePath("/modeles");
  revalidatePath("/projets");
  revalidatePath("/stats");
  return category;
}

export async function setCategoryArchived(id: string, archived: boolean) {
  await db.categories.setArchived(
    id,
    archived ? new Date().toISOString().slice(0, 10) : null,
  );
  revalidatePath("/modeles");
  revalidatePath("/projets");
  revalidatePath("/stats");
}
