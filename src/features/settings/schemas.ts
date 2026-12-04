import { z } from "zod";

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Saisissez un nom d'au moins 2 caractères"),
  baseCurrency: z.enum(["USD", "HTG"]),
  timezone: z
    .string()
    .trim()
    .min(1, "Choisissez un fuseau horaire")
    .refine((timezone) => {
      try {
        new Intl.DateTimeFormat("fr-FR", { timeZone: timezone });
        return true;
      } catch {
        return false;
      }
    }, "Fuseau horaire invalide"),
});

export type ProfileInput = z.infer<typeof profileSchema>;
