"use client";

import { Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import type { Category, ProjectTemplate } from "@/data/repositories/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { createCategory } from "@/features/categories/actions";
import {
  categorySchema,
  type CategoryInput,
} from "@/features/categories/schemas";
import { createTemplate } from "@/features/templates/actions";
import {
  templateSchema,
  type TemplateInput,
} from "@/features/templates/schemas";

interface TemplateListProps {
  initialTemplates: ProjectTemplate[];
  initialCategories: Category[];
}

export function TemplateList({
  initialTemplates,
  initialCategories,
}: TemplateListProps) {
  const [templateOpen, setTemplateOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const templateForm = useForm<TemplateInput>({
    resolver: zodResolver(templateSchema),
    defaultValues: {
      name: "",
      categoryId: initialCategories[0]?.id ?? "",
      deliveryDays: "5",
      minPrice: "100",
      currency: "USD",
      deliverables: "",
    },
  });
  const categoryForm = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", isDefault: false },
  });

  function submitTemplate(input: TemplateInput) {
    setError(null);
    startTransition(async () => {
      try {
        await createTemplate(input);
        templateForm.reset();
        setTemplateOpen(false);
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible d'enregistrer le modèle",
        );
      }
    });
  }

  function submitCategory(input: CategoryInput) {
    setError(null);
    startTransition(async () => {
      try {
        await createCategory(input);
        categoryForm.reset();
        setCategoryOpen(false);
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible d'enregistrer la catégorie",
        );
      }
    });
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setTemplateOpen(true)}>
          <Plus size={20} aria-hidden="true" />
          Nouveau modèle
        </Button>
        <Button variant="secondary" onClick={() => setCategoryOpen(true)}>
          Nouvelle catégorie
        </Button>
      </div>

      <section className="mt-6">
        <h2 className="text-sm font-semibold">Catégories</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {initialCategories.map((category) => (
            <Badge key={category.id}>{category.name}</Badge>
          ))}
        </div>
      </section>

      {initialTemplates.length === 0 ? (
        <section className="mt-6 border border-border bg-surface p-6">
          <p className="text-sm text-muted">Aucun modèle pour le moment.</p>
        </section>
      ) : (
        <div className="mt-6 divide-y divide-border border-y border-border">
          {initialTemplates.map((template) => (
            <article
              key={template.id}
              className="flex min-h-20 items-center justify-between gap-4 py-3"
            >
              <div>
                <p className="font-medium">{template.name}</p>
                <p className="text-sm text-muted">
                  {template.deliveryDays} jours · {template.minPrice}{" "}
                  {template.currency}
                </p>
              </div>
              <Badge tone="info">
                {template.deliverables.length} livrables
              </Badge>
            </article>
          ))}
        </div>
      )}

      <Sheet
        open={templateOpen}
        onOpenChange={setTemplateOpen}
        title="Nouveau modèle"
      >
        <form
          className="mt-4 grid gap-4"
          onSubmit={templateForm.handleSubmit(submitTemplate)}
          noValidate
        >
          <label className="grid gap-1 text-sm font-medium">
            Nom
            <Input {...templateForm.register("name")} />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Catégorie
            <select
              className="border border-border bg-background px-3"
              {...templateForm.register("categoryId")}
            >
              {initialCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="grid gap-1 text-sm font-medium">
              Délai (jours)
              <Input
                type="number"
                min="1"
                inputMode="numeric"
                {...templateForm.register("deliveryDays")}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Prix minimum
              <Input
                inputMode="decimal"
                {...templateForm.register("minPrice")}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Devise
              <select
                className="border border-border bg-background px-3"
                {...templateForm.register("currency")}
              >
                <option value="USD">USD</option>
                <option value="HTG">HTG</option>
              </select>
            </label>
          </div>
          <label className="grid gap-1 text-sm font-medium">
            Livrables, un par ligne
            <textarea
              className="min-h-28 border border-border bg-background p-3"
              {...templateForm.register("deliverables")}
            />
            {templateForm.formState.errors.deliverables ? (
              <span className="text-sm text-danger">
                {templateForm.formState.errors.deliverables.message}
              </span>
            ) : null}
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setTemplateOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={isPending} className="flex-1">
              {isPending ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
        </form>
      </Sheet>

      <Sheet
        open={categoryOpen}
        onOpenChange={setCategoryOpen}
        title="Nouvelle catégorie"
      >
        <form
          className="mt-4 grid gap-4"
          onSubmit={categoryForm.handleSubmit(submitCategory)}
        >
          <label className="grid gap-1 text-sm font-medium">
            Nom
            <Input {...categoryForm.register("name")} />
            {categoryForm.formState.errors.name ? (
              <span className="text-sm text-danger">
                {categoryForm.formState.errors.name.message}
              </span>
            ) : null}
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" {...categoryForm.register("isDefault")} />
            Catégorie par défaut
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setCategoryOpen(false)}>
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
