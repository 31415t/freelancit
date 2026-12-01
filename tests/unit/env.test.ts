import { describe, expect, it } from "vitest";

import { env } from "../../src/lib/env";

describe("configuration environnement", () => {
  it("utilise le mock par défaut", () => {
    expect(env.NEXT_PUBLIC_DATA_SOURCE).toBe("mock");
  });
});
