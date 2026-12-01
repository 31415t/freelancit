import { connection } from "next/server";

import { db } from "@/data";

export async function listTemplates() {
  await connection();
  return db.templates.list();
}
