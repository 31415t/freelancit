"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authenticate } from "./auth-actions";

export function AuthForms({ nextPath }: { nextPath: string }) {
  const [state, formAction, pending] = useActionState(authenticate, {});

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-xl content-center gap-8 px-4 py-10">
      <header>
        <h1 className="text-2xl font-semibold">Connexion à POF</h1>
        <p className="mt-2 text-sm text-muted">
          Connectez-vous ou créez un compte pour retrouver votre activité.
        </p>
      </header>

      <section className="grid gap-3 border border-border bg-surface p-5">
        <h2 className="text-lg font-medium">Se connecter</h2>
        <form action={formAction} className="grid gap-4">
          <input type="hidden" name="intent" value="sign-in" />
          <input type="hidden" name="next" value={nextPath} />
          <label className="grid gap-1 text-sm font-medium">
            Adresse courriel
            <Input type="email" name="email" autoComplete="email" required />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Mot de passe
            <Input
              type="password"
              name="password"
              autoComplete="current-password"
              minLength={6}
              required
            />
          </label>
          <Button type="submit" disabled={pending}>
            {pending ? "Connexion…" : "Se connecter"}
          </Button>
        </form>
      </section>

      <section className="grid gap-3 border border-border p-5">
        <h2 className="text-lg font-medium">Créer un compte</h2>
        <form action={formAction} className="grid gap-4">
          <input type="hidden" name="intent" value="sign-up" />
          <input type="hidden" name="next" value={nextPath} />
          <label className="grid gap-1 text-sm font-medium">
            Nom affiché
            <Input
              name="displayName"
              autoComplete="name"
              maxLength={80}
              required
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Adresse courriel
            <Input type="email" name="email" autoComplete="email" required />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Mot de passe
            <Input
              type="password"
              name="password"
              autoComplete="new-password"
              minLength={6}
              required
            />
          </label>
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? "Création…" : "Créer mon compte"}
          </Button>
        </form>
      </section>

      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      {state.message ? (
        <p role="status" className="text-sm text-success">
          {state.message}
        </p>
      ) : null}
    </main>
  );
}
