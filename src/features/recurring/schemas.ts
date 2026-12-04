import { z } from "zod";

import { decimal } from "@/domain/money";

const positiveAmount = z
  .string()
  .regex(/^\d+(?:[.,]\d{1,2})?$/, "Montant invalide")
  .refine(
    (value) =>
      /^\d+(?:[.,]\d{1,2})?$/.test(value) &&
      decimal(value.replace(",", ".")).gt(0),
    {
      message: "Le montant doit être supérieur à zéro",
    },
  );

const positiveRate = z
  .string()
  .regex(/^\d+(?:[.,]\d{1,8})?$/, "Taux invalide")
  .refine(
    (value) =>
      /^\d+(?:[.,]\d{1,8})?$/.test(value) &&
      decimal(value.replace(",", ".")).gt(0),
    {
      message: "Le taux doit être supérieur à zéro",
    },
  );

export const recurringRuleSchema = z
  .object({
    kind: z.enum(["expense", "income"]),
    projectId: z.string(),
    description: z.string().trim().min(2, "La description est obligatoire"),
    amount: positiveAmount,
    currency: z.enum(["USD", "HTG"]),
    cycle: z.enum(["weekly", "monthly", "quarterly", "yearly"]),
    nextDueOn: z.string().date("Date d'échéance invalide"),
    endOn: z.string(),
    isActive: z.boolean(),
  })
  .superRefine((rule, context) => {
    if (rule.kind === "income" && !rule.projectId) {
      context.addIssue({
        code: "custom",
        path: ["projectId"],
        message: "Choisissez le projet récurrent concerné",
      });
    }
    if (rule.endOn && rule.endOn < rule.nextDueOn) {
      context.addIssue({
        code: "custom",
        path: ["endOn"],
        message: "La fin ne peut précéder la prochaine échéance",
      });
    }
  });

export const occurrenceConfirmationSchema = z.object({
  amount: positiveAmount,
  fxRate: positiveRate,
});

export type RecurringRuleInput = z.infer<typeof recurringRuleSchema>;
