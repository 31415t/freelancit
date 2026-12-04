import { z } from "zod";

export const envSchema = z
  .object({
    NEXT_PUBLIC_DATA_SOURCE: z.enum(["mock", "supabase"]).default("mock"),
    NEXT_PUBLIC_MOCK_LATENCY_MIN_MS: z.coerce
      .number()
      .int()
      .min(0)
      .default(100),
    NEXT_PUBLIC_MOCK_LATENCY_MAX_MS: z.coerce
      .number()
      .int()
      .min(0)
      .default(400),
    NEXT_PUBLIC_MOCK_ERRORS: z.enum(["true", "false"]).default("false"),
    NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  })
  .superRefine((value, context) => {
    if (value.NEXT_PUBLIC_DATA_SOURCE !== "supabase") return;

    if (!value.NEXT_PUBLIC_SUPABASE_URL) {
      context.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_SUPABASE_URL"],
        message: "Required when NEXT_PUBLIC_DATA_SOURCE=supabase",
      });
    }

    if (!value.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      context.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_SUPABASE_ANON_KEY"],
        message: "Required when NEXT_PUBLIC_DATA_SOURCE=supabase",
      });
    }
  });

export const env = envSchema.parse({
  NEXT_PUBLIC_DATA_SOURCE: process.env.NEXT_PUBLIC_DATA_SOURCE,
  NEXT_PUBLIC_MOCK_LATENCY_MIN_MS: process.env.NEXT_PUBLIC_MOCK_LATENCY_MIN_MS,
  NEXT_PUBLIC_MOCK_LATENCY_MAX_MS: process.env.NEXT_PUBLIC_MOCK_LATENCY_MAX_MS,
  NEXT_PUBLIC_MOCK_ERRORS: process.env.NEXT_PUBLIC_MOCK_ERRORS,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
});

export function getSupabaseCredentials() {
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } = env;
  if (!NEXT_PUBLIC_SUPABASE_URL || !NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new Error(
      "Supabase requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY",
    );
  }
  return {
    url: NEXT_PUBLIC_SUPABASE_URL,
    anonKey: NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
}
