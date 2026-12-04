"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

export interface AuthFormState {
  error?: string;
  message?: string;
}

const credentialsSchema = z.object({
  intent: z.enum(["sign-in", "sign-up"]),
  displayName: z.string().trim().min(1).max(80).optional(),
  email: z.string().trim().email().max(254),
  password: z.string().min(6).max(128),
  next: z.string().optional(),
});

function safeNextPath(path: string | undefined): string {
  return path?.startsWith("/") && !path.startsWith("//") && !path.includes("\\")
    ? path
    : "/";
}

export async function authenticate(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = credentialsSchema.safeParse({
    intent: formData.get("intent"),
    displayName: formData.get("displayName") || undefined,
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) {
    return {
      error:
        "Vérifiez votre nom, votre adresse courriel et votre mot de passe.",
    };
  }

  const { intent, displayName, email, password, next } = parsed.data;
  const supabase = await createClient();
  if (intent === "sign-in") {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) return { error: error.message };
    redirect(safeNextPath(next));
  }

  if (!displayName) {
    return { error: "Le nom affiché est requis pour créer un compte." };
  }

  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");
  let emailRedirectTo: string | undefined;
  if (origin) {
    try {
      const parsedOrigin = new URL(origin);
      if (
        parsedOrigin.protocol === "https:" ||
        ["localhost", "127.0.0.1", "::1"].includes(parsedOrigin.hostname)
      ) {
        const callbackUrl = new URL("/auth/callback", parsedOrigin);
        callbackUrl.searchParams.set("next", safeNextPath(next));
        emailRedirectTo = callbackUrl.toString();
      }
    } catch {
      return { error: "L'origine de la demande de connexion est invalide." };
    }
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      ...(emailRedirectTo ? { emailRedirectTo } : {}),
    },
  });
  if (error) return { error: error.message };
  if (data.session) redirect(safeNextPath(next));

  return {
    message:
      "Compte créé. Consultez votre courriel pour confirmer l'adresse et terminer la connexion.",
  };
}

export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
  redirect("/connexion");
}
