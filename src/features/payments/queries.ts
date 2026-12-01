import { connection } from "next/server";

import { db } from "@/data";

export async function listMovements() {
  await connection();
  return db.payments.list();
}

export async function listMovementProjects() {
  await connection();
  return db.projects.list();
}
