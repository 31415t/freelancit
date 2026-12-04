import { connection } from "next/server";

import { db } from "@/data";

export async function listCategories(includeArchived = false) {
  await connection();
  return db.categories.list(includeArchived);
}
