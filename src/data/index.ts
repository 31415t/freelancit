import { env } from "../lib/env";

import { createMockRepositories, resetMockState } from "./mock/repositories";
import { supabaseRepositories } from "./supabase";

export const db =
  env.NEXT_PUBLIC_DATA_SOURCE === "supabase"
    ? supabaseRepositories()
    : createMockRepositories();

export { resetMockState };
