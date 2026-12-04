"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import type { Profile } from "@/data/repositories/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateProfile } from "@/features/settings/actions";
import { profileSchema, type ProfileInput } from "@/features/settings/schemas";

export function ProfileSettings({
  profile,
  canChangeBaseCurrency,
  isDemo,
}: {
  profile: Profile;
  canChangeBaseCurrency: boolean;
  isDemo: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();
  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: profile.displayName,
      baseCurrency: profile.baseCurrency === "HTG" ? "HTG" : "USD",
      timezone: profile.timezone,
    },
  });

  function submit(input: ProfileInput) {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      try {
        await updateProfile(input);
        setSaved(true);
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible d'enregistrer le profil",
        );
      }
    });
  }

  return (
    <div className="grid gap-6">
      {isDemo ? (
        <p className="border border-border bg-surface p-4 text-sm text-muted">
          Mode démonstration : le profil est enregistré dans le stockage local.
        </p>
      ) : null}
      <form
        className="grid max-w-xl gap-4"
        onSubmit={form.handleSubmit(submit)}
      >
        <label className="grid gap-1 text-sm font-medium">
          Nom affiché
          <Input autoComplete="name" {...form.register("displayName")} />
          {form.formState.errors.displayName ? (
            <span className="text-sm text-danger">
              {form.formState.errors.displayName.message}
            </span>
          ) : null}
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Devise de base
          <select
            className="min-h-11 border border-border bg-background px-3 text-base"
            {...form.register("baseCurrency")}
            disabled={!canChangeBaseCurrency}
          >
            <option value="USD">USD</option>
            <option value="HTG">HTG</option>
          </select>
          {!canChangeBaseCurrency ? (
            <span className="text-sm text-muted">
              La devise de base est verrouillée après le premier mouvement
              financier pour préserver les conversions historiques.
            </span>
          ) : null}
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Fuseau horaire
          <Input
            autoComplete="off"
            placeholder="America/Port-au-Prince"
            {...form.register("timezone")}
          />
          {form.formState.errors.timezone ? (
            <span className="text-sm text-danger">
              {form.formState.errors.timezone.message}
            </span>
          ) : null}
        </label>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        {saved ? (
          <p role="status" className="text-sm text-success">
            Profil enregistré.
          </p>
        ) : null}
        <Button
          type="submit"
          disabled={isPending}
          className="sm:justify-self-start"
        >
          {isPending ? "Enregistrement…" : "Enregistrer le profil"}
        </Button>
      </form>
    </div>
  );
}
