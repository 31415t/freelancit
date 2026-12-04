"use client";

import { Archive, Pencil, Plus, RotateCcw } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  createClient,
  setClientArchived,
  updateClient,
} from "@/features/clients/actions";
import { clientSchema, type ClientInput } from "@/features/clients/schemas";
import type { Client } from "@/data/repositories/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";

export function ClientList({ initialClients }: { initialClients: Client[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [type, setType] = useState<"person" | "company">("person");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const form = useForm<ClientInput>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      type: "person",
      firstName: "",
      lastName: "",
      companyName: "",
      address: "",
      phone: "",
      email: "",
    },
  });

  const clients = useMemo(() => {
    const term = search.trim().toLowerCase();
    return initialClients.filter(
      (client) =>
        (showArchived || client.archivedAt === null) &&
        [client.firstName, client.lastName, client.companyName, client.email]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(term),
    );
  }, [initialClients, search, showArchived]);

  function submit(input: ClientInput) {
    setError(null);
    startTransition(async () => {
      try {
        if (editingId) {
          await updateClient(editingId, input);
        } else {
          await createClient(input);
        }
        form.reset();
        setEditingId(null);
        setType("person");
        setOpen(false);
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible d'enregistrer le client",
        );
      }
    });
  }

  function startCreate() {
    setEditingId(null);
    setType("person");
    form.reset({
      type: "person",
      firstName: "",
      lastName: "",
      companyName: "",
      address: "",
      phone: "",
      email: "",
    });
    setOpen(true);
  }

  function startEdit(client: Client) {
    setEditingId(client.id);
    setType(client.type);
    form.reset({
      type: client.type,
      firstName: client.firstName ?? "",
      lastName: client.lastName ?? "",
      companyName: client.companyName ?? "",
      address: client.address ?? "",
      phone: client.phone ?? "",
      email: client.email ?? "",
    });
    setOpen(true);
  }

  function archive(client: Client) {
    setError(null);
    startTransition(async () => {
      try {
        await setClientArchived(client.id, client.archivedAt === null);
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible de modifier l'archivage du client",
        );
      }
    });
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher un client"
          aria-label="Rechercher un client"
        />
        <Button
          variant="secondary"
          onClick={() => setShowArchived((value) => !value)}
        >
          {showArchived ? "Masquer les archivés" : "Afficher les archivés"}
        </Button>
        <Button onClick={startCreate} className="sm:min-w-40">
          <Plus size={20} aria-hidden="true" />
          Ajouter un client
        </Button>
      </div>

      {clients.length === 0 ? (
        <section className="mt-6 border border-border bg-surface p-6">
          <p className="text-sm text-muted">Aucun client ne correspond.</p>
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => setOpen(true)}
          >
            Ajouter un client
          </Button>
        </section>
      ) : (
        <div className="mt-6 divide-y divide-border border-y border-border">
          {clients.map((client) => (
            <article
              key={client.id}
              className="flex min-h-16 items-center justify-between gap-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {client.type === "company"
                    ? client.companyName
                    : [client.firstName, client.lastName]
                        .filter(Boolean)
                        .join(" ")}
                </p>
                {client.email ? (
                  <p className="truncate text-sm text-muted">{client.email}</p>
                ) : null}
              </div>
              {client.isSelf ? (
                <Badge tone="info">Personnel</Badge>
              ) : (
                <div className="flex items-center gap-1">
                  {client.archivedAt ? (
                    <Badge tone="warning">Archivé</Badge>
                  ) : (
                    <Badge>
                      {client.type === "company" ? "Entreprise" : "Personne"}
                    </Badge>
                  )}
                  <button
                    type="button"
                    className="flex size-11 items-center justify-center"
                    aria-label={`Modifier ${client.companyName ?? client.firstName ?? "le client"}`}
                    onClick={() => startEdit(client)}
                    disabled={isPending || client.archivedAt !== null}
                  >
                    <Pencil size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="flex size-11 items-center justify-center"
                    aria-label={
                      client.archivedAt
                        ? "Restaurer le client"
                        : "Archiver le client"
                    }
                    onClick={() => archive(client)}
                    disabled={isPending}
                  >
                    {client.archivedAt ? (
                      <RotateCcw size={18} aria-hidden="true" />
                    ) : (
                      <Archive size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={editingId ? "Modifier le client" : "Ajouter un client"}
      >
        <form
          className="mt-4 grid gap-4"
          onSubmit={form.handleSubmit(submit)}
          noValidate
        >
          <label className="grid gap-1 text-sm font-medium">
            Type
            <select
              className="border border-border bg-background px-3"
              {...form.register("type")}
              onChange={(event) => {
                form.setValue(
                  "type",
                  event.target.value as "person" | "company",
                );
                setType(event.target.value as "person" | "company");
              }}
            >
              <option value="person">Personne</option>
              <option value="company">Entreprise</option>
            </select>
          </label>

          {type === "person" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-medium">
                Prénom
                <Input
                  {...form.register("firstName")}
                  autoComplete="given-name"
                />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Nom
                <Input
                  {...form.register("lastName")}
                  autoComplete="family-name"
                />
                {form.formState.errors.lastName ? (
                  <span className="text-sm text-danger">
                    {form.formState.errors.lastName.message}
                  </span>
                ) : null}
              </label>
            </div>
          ) : (
            <label className="grid gap-1 text-sm font-medium">
              Nom de l&apos;entreprise
              <Input {...form.register("companyName")} />
              {form.formState.errors.companyName ? (
                <span className="text-sm text-danger">
                  {form.formState.errors.companyName.message}
                </span>
              ) : null}
            </label>
          )}

          <label className="grid gap-1 text-sm font-medium">
            Adresse
            <Input
              {...form.register("address")}
              autoComplete="street-address"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Téléphone
            <Input {...form.register("phone")} type="tel" autoComplete="tel" />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Email
            <Input
              {...form.register("email")}
              type="email"
              autoComplete="email"
            />
            {form.formState.errors.email ? (
              <span className="text-sm text-danger">
                {form.formState.errors.email.message}
              </span>
            ) : null}
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <div className="sticky bottom-0 flex gap-2 bg-background py-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={isPending} className="flex-1">
              {isPending ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
