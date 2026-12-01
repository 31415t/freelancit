import { z } from "zod";

export const templateSchema = z.object({
  name: z.string().trim().min(2, "Le nom est obligatoire"),
  categoryId: z.string().min(1, "Choisissez une catégorie"),
  deliveryDays: z
    .string()
    .regex(/^\d+$/, "Saisissez un nombre entier")
    .refine((value) => Number(value) >= 1, "Minimum 1 jour"),
  minPrice: z.string().regex(/^\d+(?:[.,]\d{1,2})?$/, "Montant invalide"),
  currency: z.enum(["USD", "HTG"]),
  deliverables: z.string().trim().min(1, "Ajoutez au moins un livrable"),
});

export type TemplateInput = z.infer<typeof templateSchema>;
