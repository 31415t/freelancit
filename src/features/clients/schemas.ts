import { z } from "zod";

export const clientSchema = z
  .object({
    type: z.enum(["person", "company"]),
    firstName: z.string().trim().optional(),
    lastName: z.string().trim().optional(),
    companyName: z.string().trim().optional(),
    address: z.string().trim().optional(),
    phone: z.string().trim().optional(),
    email: z.email("Adresse email invalide").optional().or(z.literal("")),
  })
  .superRefine((value, context) => {
    if (value.type === "person" && !value.lastName) {
      context.addIssue({
        code: "custom",
        path: ["lastName"],
        message: "Le nom est obligatoire",
      });
    }
    if (value.type === "company" && !value.companyName) {
      context.addIssue({
        code: "custom",
        path: ["companyName"],
        message: "Le nom de l'entreprise est obligatoire",
      });
    }
  });

export type ClientInput = z.infer<typeof clientSchema>;
