import { z } from "zod";

export const movementSchema = z.object({
  projectId: z.string().min(1, "Choisissez un projet"),
  kind: z.enum(["payment", "refund", "discount"]),
  amount: z
    .string()
    .regex(/^\d+(?:[.,]\d{1,2})?$/, "Montant invalide")
    .refine((value) => Number(value.replace(",", ".")) > 0, {
      message: "Le montant doit être supérieur à zéro",
    }),
  fxRate: z
    .string()
    .regex(/^\d+(?:[.,]\d{1,8})?$/, "Taux invalide")
    .refine((value) => Number(value.replace(",", ".")) > 0, {
      message: "Le taux doit être supérieur à zéro",
    }),
  occurredOn: z.string().min(1, "Choisissez une date"),
  note: z.string().trim().optional(),
});

export type MovementInput = z.infer<typeof movementSchema>;
