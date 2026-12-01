import { z } from "zod";

export const projectSchema = z
  .object({
    templateId: z.string().optional(),
    clientId: z.string().min(1, "Choisissez un client"),
    categoryId: z.string().min(1, "Choisissez une catégorie"),
    name: z.string().trim().min(2, "Le nom est obligatoire"),
    billingMode: z.enum(["fixed", "recurring"]),
    startDate: z.string().min(1, "Choisissez une date"),
    dueDate: z.string().optional(),
    totalPrice: z.string().optional(),
    currency: z.enum(["USD", "HTG"]),
    deliverables: z.string().trim().min(1, "Ajoutez au moins un livrable"),
  })
  .superRefine((value, context) => {
    if (value.billingMode === "fixed" && !value.totalPrice) {
      context.addIssue({
        code: "custom",
        path: ["totalPrice"],
        message: "Le prix est obligatoire",
      });
    }
    if (
      value.billingMode === "fixed" &&
      value.dueDate &&
      value.dueDate < value.startDate
    ) {
      context.addIssue({
        code: "custom",
        path: ["dueDate"],
        message: "L'échéance ne peut précéder le démarrage",
      });
    }
  });

export type ProjectInput = z.infer<typeof projectSchema>;
