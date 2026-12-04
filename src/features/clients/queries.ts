import { connection } from "next/server";

import { db } from "@/data";

export async function listClients(includeArchived = false) {
  await connection();
  return db.clients.list(includeArchived);
}
