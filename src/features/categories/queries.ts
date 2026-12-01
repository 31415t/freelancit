import { connection } from "next/server";

import { db } from "@/data";

export async function listCategories() {
  await connection();
  return db.categories.list();
}
