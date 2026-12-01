import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_DATA_SOURCE: z.enum(["mock", "supabase"]).default("mock"),
  NEXT_PUBLIC_MOCK_LATENCY_MIN_MS: z.coerce.number().int().min(0).default(100),
  NEXT_PUBLIC_MOCK_LATENCY_MAX_MS: z.coerce.number().int().min(0).default(400),
  NEXT_PUBLIC_MOCK_ERRORS: z.enum(["true", "false"]).default("false"),
});

export const env = envSchema.parse({
  NEXT_PUBLIC_DATA_SOURCE: process.env.NEXT_PUBLIC_DATA_SOURCE,
  NEXT_PUBLIC_MOCK_LATENCY_MIN_MS: process.env.NEXT_PUBLIC_MOCK_LATENCY_MIN_MS,
  NEXT_PUBLIC_MOCK_LATENCY_MAX_MS: process.env.NEXT_PUBLIC_MOCK_LATENCY_MAX_MS,
  NEXT_PUBLIC_MOCK_ERRORS: process.env.NEXT_PUBLIC_MOCK_ERRORS,
});
