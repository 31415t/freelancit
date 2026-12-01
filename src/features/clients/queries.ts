import { connection } from "next/server";

import { db } from "@/data";

export async function listClients() {
  await connection();
  return db.clients.list();
}
