"use client";

import { Archive, Pencil, Plus, RotateCcw } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import type { Category, ProjectTemplate } from "@/data/repositories/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import {
  createTemplate,
  setTemplateArchived,
  updateTemplate,
} from "@/features/templates/actions";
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
  const router = useRouter();
  const [templateOpen, setTemplateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);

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
  const selectedCategoryId = useWatch({
    control: templateForm.control,
    name: "categoryId",
  });
  const templates = useMemo(
    () =>
      initialTemplates.filter(
        (template) => showArchived || template.archivedAt === null,
      ),
    [initialTemplates, showArchived],
  );

  function submitTemplate(input: TemplateInput) {
    setError(null);
    startTransition(async () => {
      try {
        if (editingId) {
          await updateTemplate(editingId, input);
        } else {
          await createTemplate(input);
        }
        templateForm.reset();
        setEditingId(null);
        setTemplateOpen(false);
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible d'enregistrer le modèle",
        );
      }
    });
  }

  function startCreate() {
    setEditingId(null);
    templateForm.reset({
      name: "",
      categoryId:
        initialCategories.find((category) => !category.archivedAt)?.id ?? "",
      deliveryDays: "5",
      minPrice: "100",
      currency: "USD",
      deliverables: "",
    });
    setTemplateOpen(true);
  }

  function startEdit(template: ProjectTemplate) {
    setEditingId(template.id);
    templateForm.reset({
      name: template.name,
      categoryId: template.categoryId,
      deliveryDays: String(template.deliveryDays),
      minPrice: template.minPrice,
      currency: template.currency === "HTG" ? "HTG" : "USD",
      deliverables: template.deliverables.join("\n"),
    });
    setTemplateOpen(true);
  }

  function archive(template: ProjectTemplate) {
    setError(null);
    startTransition(async () => {
      try {
        await setTemplateArchived(template.id, template.archivedAt === null);
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible de modifier l'archivage du modèle",
        );
      }
    });
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={startCreate}>
          <Plus size={20} aria-hidden="true" />
          Nouveau modèle
        </Button>
        <Button
          variant="secondary"
          onClick={() => setShowArchived((value) => !value)}
        >
          {showArchived ? "Masquer les archivés" : "Afficher les archivés"}
        </Button>
      </div>

      {templates.length === 0 ? (
        <section className="mt-6 border border-border bg-surface p-6">
          <p className="text-sm text-muted">Aucun modèle pour le moment.</p>
        </section>
      ) : (
        <div className="mt-6 divide-y divide-border border-y border-border">
          {templates.map((template) => (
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
              <div className="flex items-center gap-1">
                {template.archivedAt ? (
                  <Badge tone="warning">Archivé</Badge>
                ) : (
                  <Badge tone="info">
                    {template.deliverables.length} livrables
                  </Badge>
                )}
                <button
                  type="button"
                  className="flex size-11 items-center justify-center"
                  aria-label={`Modifier ${template.name}`}
                  onClick={() => startEdit(template)}
                  disabled={isPending || template.archivedAt !== null}
                >
                  <Pencil size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="flex size-11 items-center justify-center"
                  aria-label={
                    template.archivedAt
                      ? "Restaurer le modèle"
                      : "Archiver le modèle"
                  }
                  onClick={() => archive(template)}
                  disabled={isPending}
                >
                  {template.archivedAt ? (
                    <RotateCcw size={18} aria-hidden="true" />
                  ) : (
                    <Archive size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Sheet
        open={templateOpen}
        onOpenChange={setTemplateOpen}
        title={editingId ? "Modifier le modèle" : "Nouveau modèle"}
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
              {initialCategories
                .filter(
                  (category) =>
                    category.archivedAt === null ||
                    category.id === selectedCategoryId,
                )
                .map((category) => (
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
    </div>
  );
}
