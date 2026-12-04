import { connection } from "next/server";

import { db } from "@/data";

export async function listTemplates(includeArchived = false) {
  await connection();
  return db.templates.list(includeArchived);
}
