import { z } from "zod";

import { decimal } from "@/domain/money";

const positiveDecimal = (message: string, decimals: number) => {
  const pattern = new RegExp(`^\\d+(?:[.,]\\d{1,${decimals}})?$`);
  return z
    .string()
    .regex(pattern, "Valeur invalide")
    .refine(
      (value) => pattern.test(value) && decimal(value.replace(",", ".")).gt(0),
      message,
    );
};

export const expenseSchema = z.object({
  projectId: z.string(),
  description: z.string().trim().min(2, "La description est obligatoire"),
  amount: positiveDecimal("Le montant doit être supérieur à zéro", 2),
  currency: z.enum(["USD", "HTG"]),
  fxRate: positiveDecimal("Le taux doit être supérieur à zéro", 8),
  incurredOn: z.string().date("Date invalide"),
});

export type ExpenseInput = z.infer<typeof expenseSchema>;
