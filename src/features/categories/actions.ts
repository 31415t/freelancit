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
