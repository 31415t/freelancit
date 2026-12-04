import { describe, expect, it } from "vitest";

import { env, envSchema } from "../../src/lib/env";

describe("configuration environnement", () => {
  it("utilise le mock par défaut", () => {
    expect(env.NEXT_PUBLIC_DATA_SOURCE).toBe("mock");
  });

  it("exige les identifiants publics quand Supabase est sélectionné", () => {
    const result = envSchema.safeParse({
      NEXT_PUBLIC_DATA_SOURCE: "supabase",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path[0])).toEqual(
        expect.arrayContaining([
          "NEXT_PUBLIC_SUPABASE_URL",
          "NEXT_PUBLIC_SUPABASE_ANON_KEY",
        ]),
      );
    }
  });

  it("accepte les identifiants Supabase valides", () => {
    const result = envSchema.safeParse({
      NEXT_PUBLIC_DATA_SOURCE: "supabase",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "public-test-key",
    });

    expect(result.success).toBe(true);
  });
});
