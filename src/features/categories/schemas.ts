import { z } from "zod";

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères"),
  isDefault: z.boolean(),
});

export type CategoryInput = z.infer<typeof categorySchema>;
