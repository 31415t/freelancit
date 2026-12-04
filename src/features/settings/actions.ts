"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/data";
import { profileSchema, type ProfileInput } from "./schemas";

export async function updateProfile(input: ProfileInput) {
  const parsed = profileSchema.parse(input);
  const currentProfile = await db.auth.getCurrentUser();
  if (parsed.baseCurrency !== currentProfile.baseCurrency) {
    const [payments, expenses] = await Promise.all([
      db.payments.list(),
      db.expenses.list(),
    ]);
    if (payments.length || expenses.length) {
      throw new Error(
        "La devise de base ne peut plus changer après la saisie de mouvements financiers",
      );
    }
  }
  const profile = await db.auth.updateProfile(parsed);
  revalidatePath("/");
  revalidatePath("/aujourdhui");
  revalidatePath("/finances");
  revalidatePath("/parametres");
  return profile;
}
