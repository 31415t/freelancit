"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import type {
  Category,
  Client,
  Project,
  ProjectTemplate,
  ProjectStatus,
} from "@/data/repositories/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { createProject } from "@/features/projects/actions";
import { projectSchema, type ProjectInput } from "@/features/projects/schemas";

interface ProjectListProps {
  initialProjects: Project[];
  clients: Client[];
  categories: Category[];
  templates: ProjectTemplate[];
  initialStatus: string;
  initialClient: string;
  initialCategory: string;
}

const statusLabels: Record<ProjectStatus, string> = {
  active: "Actif",
  paused: "En pause",
  completed: "Terminé",
  cancelled: "Annulé",
};

const statusTone: Record<
  ProjectStatus,
  "success" | "warning" | "info" | "danger"
> = {
  active: "success",
  paused: "warning",
  completed: "info",
  cancelled: "danger",
};

export function ProjectList({
  initialProjects,
  clients,
  categories,
  templates,
  initialStatus,
  initialClient,
  initialCategory,
}: ProjectListProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [billingMode, setBillingMode] = useState<"fixed" | "recurring">(
    "fixed",
  );
  const [isPending, startTransition] = useTransition();
  const form = useForm<ProjectInput>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      templateId: "",
      clientId: clients.find((client) => !client.isSelf)?.id ?? "",
      categoryId: categories[0]?.id ?? "",
      name: "",
      billingMode: "fixed",
      startDate: new Date().toISOString().slice(0, 10),
      dueDate: "",
      totalPrice: "",
      currency: "USD",
      deliverables: "",
    },
  });

  const filteredProjects = useMemo(() => {
    const term = search.trim().toLowerCase();
    return initialProjects.filter((project) => {
      const matchesSearch =
        !term ||
        project.name.toLowerCase().includes(term) ||
        clients
          .find((client) => client.id === project.clientId)
          ?.companyName?.toLowerCase()
          .includes(term);
      const matchesClient =
        !initialClient || project.clientId === initialClient;
      const matchesCategory =
        !initialCategory || project.categoryId === initialCategory;
      return matchesSearch && matchesClient && matchesCategory;
    });
  }, [initialProjects, clients, search, initialClient, initialCategory]);

  function updateUrl(key: string, value: string) {
    const params = new URLSearchParams(window.location.search);
    if (value) params.set(key, value);
    else params.delete(key);
    router.push(`/projets?${params.toString()}`);
  }

  function selectTemplate(templateId: string) {
    const template = templates.find((item) => item.id === templateId);
    if (!template) return;
    const startDate =
      form.getValues("startDate") || new Date().toISOString().slice(0, 10);
    const dueDate = new Date(`${startDate}T00:00:00`);
    dueDate.setDate(dueDate.getDate() + template.deliveryDays);
    form.setValue("templateId", templateId);
    form.setValue("name", template.name);
    form.setValue("categoryId", template.categoryId);
    form.setValue("dueDate", dueDate.toISOString().slice(0, 10));
    form.setValue("totalPrice", template.minPrice);
    form.setValue("currency", template.currency as "USD" | "HTG");
    form.setValue("deliverables", template.deliverables.join("\n"));
  }

  function submit(input: ProjectInput) {
    setError(null);
    startTransition(async () => {
      try {
        await createProject(input);
        form.reset();
        setOpen(false);
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible d'enregistrer le projet",
        );
      }
    });
  }

  const counts = (status: ProjectStatus) =>
    initialProjects.filter((project) => project.status === status).length;

  const statusTabs: readonly [string, string][] = [
    ["all", "Tous"],
    ["active", `Actifs ${counts("active")}`],
    ["paused", `En pause ${counts("paused")}`],
    ["completed", `Terminés ${counts("completed")}`],
    ["cancelled", `Annulés ${counts("cancelled")}`],
  ];

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher un projet"
          aria-label="Rechercher un projet"
          className="sm:max-w-xs"
        />
        <Button onClick={() => setOpen(true)} className="sm:ml-auto">
          <Plus size={20} aria-hidden="true" />
          Nouveau projet
        </Button>
      </div>

      <div className="mt-4 flex gap-1 overflow-x-auto border-b border-border">
        {statusTabs.map(([status, label]) => (
          <button
            key={status}
            type="button"
            onClick={() => updateUrl("statut", status === "all" ? "" : status)}
            className={`min-h-11 shrink-0 border-b-2 px-3 text-sm ${
              initialStatus === status
                ? "border-accent font-medium text-foreground"
                : "border-transparent text-muted"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          Client
          <select
            className="border border-border bg-background px-3"
            value={initialClient}
            onChange={(event) => updateUrl("client", event.target.value)}
          >
            <option value="">Tous les clients</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.type === "company"
                  ? client.companyName
                  : [client.firstName, client.lastName]
                      .filter(Boolean)
                      .join(" ")}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Catégorie
          <select
            className="border border-border bg-background px-3"
            value={initialCategory}
            onChange={(event) => updateUrl("categorie", event.target.value)}
          >
            <option value="">Toutes les catégories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {filteredProjects.length === 0 ? (
        <section className="mt-6 border border-border bg-surface p-6">
          <p className="text-sm text-muted">Aucun projet ne correspond.</p>
        </section>
      ) : (
        <div className="mt-6 divide-y divide-border border-y border-border">
          {filteredProjects.map((project) => {
            const client = clients.find((item) => item.id === project.clientId);
            const category = categories.find(
              (item) => item.id === project.categoryId,
            );
            return (
              <Link
                key={project.id}
                href={`/projets/${project.id}`}
                className="block min-h-20 py-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{project.name}</p>
                    <p className="mt-1 text-sm text-muted">
                      {client?.companyName ??
                        [client?.firstName, client?.lastName]
                          .filter(Boolean)
                          .join(" ") ??
                        "Client"}
                      {category ? ` · ${category.name}` : ""}
                    </p>
                  </div>
                  <Badge tone={statusTone[project.status]}>
                    {statusLabels[project.status]}
                  </Badge>
                </div>
                {project.dueDate ? (
                  <p className="mt-2 text-xs text-muted">
                    Échéance : {project.dueDate}
                  </p>
                ) : null}
              </Link>
            );
          })}
        </div>
      )}

      <Sheet open={open} onOpenChange={setOpen} title="Nouveau projet">
        <form
          className="mt-4 grid gap-4"
          onSubmit={form.handleSubmit(submit)}
          noValidate
        >
          <label className="grid gap-1 text-sm font-medium">
            Modèle
            <select
              className="border border-border bg-background px-3"
              {...form.register("templateId")}
              onChange={(event) => selectTemplate(event.target.value)}
            >
              <option value="">Projet vierge</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Nom
            <Input {...form.register("name")} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium">
              Client
              <select
                className="border border-border bg-background px-3"
                {...form.register("clientId")}
              >
                {clients
                  .filter((client) => !client.isSelf)
                  .map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.type === "company"
                        ? client.companyName
                        : [client.firstName, client.lastName]
                            .filter(Boolean)
                            .join(" ")}
                    </option>
                  ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Catégorie
              <select
                className="border border-border bg-background px-3"
                {...form.register("categoryId")}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="grid gap-1 text-sm font-medium">
            Facturation
            <select
              className="border border-border bg-background px-3"
              {...form.register("billingMode")}
              onChange={(event) => {
                const value = event.target.value as "fixed" | "recurring";
                form.setValue("billingMode", value);
                setBillingMode(value);
              }}
            >
              <option value="fixed">Prix fixe</option>
              <option value="recurring">Récurrent</option>
            </select>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium">
              Début
              <Input type="date" {...form.register("startDate")} />
            </label>
            {billingMode === "fixed" ? (
              <label className="grid gap-1 text-sm font-medium">
                Échéance
                <Input type="date" {...form.register("dueDate")} />
              </label>
            ) : null}
          </div>
          {billingMode === "fixed" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-medium">
                Prix total
                <Input inputMode="decimal" {...form.register("totalPrice")} />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Devise
                <select
                  className="border border-border bg-background px-3"
                  {...form.register("currency")}
                >
                  <option value="USD">USD</option>
                  <option value="HTG">HTG</option>
                </select>
              </label>
            </div>
          ) : null}
          <label className="grid gap-1 text-sm font-medium">
            Livrables, un par ligne
            <textarea
              className="min-h-28 border border-border bg-background p-3"
              {...form.register("deliverables")}
            />
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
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
