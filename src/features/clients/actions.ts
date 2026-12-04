"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/data";
import { clientSchema, type ClientInput } from "./schemas";

export async function createClient(input: ClientInput) {
  const parsed = clientSchema.parse(input);
  const client = await db.clients.create({
    type: parsed.type,
    firstName: parsed.type === "person" ? (parsed.firstName ?? null) : null,
    lastName: parsed.type === "person" ? (parsed.lastName ?? null) : null,
    companyName:
      parsed.type === "company" ? (parsed.companyName ?? null) : null,
    address: parsed.address ?? null,
    phone: parsed.phone ?? null,
    email: parsed.email || null,
    isSelf: false,
  });
  revalidatePath("/clients");
  return client;
}

export async function updateClient(id: string, input: ClientInput) {
  const parsed = clientSchema.parse(input);
  const client = await db.clients.update(id, {
    type: parsed.type,
    firstName: parsed.type === "person" ? (parsed.firstName ?? null) : null,
    lastName: parsed.type === "person" ? (parsed.lastName ?? null) : null,
    companyName:
      parsed.type === "company" ? (parsed.companyName ?? null) : null,
    address: parsed.address ?? null,
    phone: parsed.phone ?? null,
    email: parsed.email || null,
  });
  revalidatePath("/clients");
  revalidatePath("/projets");
  revalidatePath("/");
  revalidatePath("/stats");
  return client;
}

export async function setClientArchived(id: string, archived: boolean) {
  await db.clients.setArchived(
    id,
    archived ? new Date().toISOString().slice(0, 10) : null,
  );
  revalidatePath("/clients");
  revalidatePath("/projets");
  revalidatePath("/");
  revalidatePath("/stats");
}
