"use client";

import { Archive, Pencil, Plus, RotateCcw } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import type { Category } from "@/data/repositories/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import {
  createCategory,
  setCategoryArchived,
  updateCategory,
} from "@/features/categories/actions";
import {
  categorySchema,
  type CategoryInput,
} from "@/features/categories/schemas";

export function CategoryList({
  initialCategories,
}: {
  initialCategories: Category[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const form = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", isDefault: false },
  });
  const categories = useMemo(
    () =>
      initialCategories.filter(
        (category) => showArchived || category.archivedAt === null,
      ),
    [initialCategories, showArchived],
  );

  function submit(input: CategoryInput) {
    setError(null);
    startTransition(async () => {
      try {
        if (editingId) {
          await updateCategory(editingId, input);
        } else {
          await createCategory(input);
        }
        setOpen(false);
        setEditingId(null);
        form.reset();
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible d'enregistrer la catégorie",
        );
      }
    });
  }

  function archive(category: Category) {
    setError(null);
    startTransition(async () => {
      try {
        await setCategoryArchived(category.id, category.archivedAt === null);
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible de modifier l'archivage de la catégorie",
        );
      }
    });
  }

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-medium">Catégories</h2>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => setShowArchived((value) => !value)}
          >
            {showArchived ? "Masquer les archivées" : "Afficher les archivées"}
          </Button>
          <Button
            onClick={() => {
              setEditingId(null);
              form.reset({ name: "", isDefault: false });
              setOpen(true);
            }}
          >
            <Plus size={18} aria-hidden="true" />
            Nouvelle catégorie
          </Button>
        </div>
      </div>
      <div className="mt-3 divide-y divide-border border-y border-border">
        {categories.map((category) => (
          <article
            key={category.id}
            className="flex min-h-14 items-center justify-between gap-3 py-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{category.name}</span>
              {category.archivedAt ? (
                <Badge tone="warning">Archivée</Badge>
              ) : category.isDefault ? (
                <Badge tone="info">Par défaut</Badge>
              ) : null}
            </div>
            <div className="flex items-center">
              <button
                type="button"
                className="flex size-11 items-center justify-center"
                aria-label={`Modifier ${category.name}`}
                disabled={isPending || category.archivedAt !== null}
                onClick={() => {
                  setEditingId(category.id);
                  form.reset({
                    name: category.name,
                    isDefault: category.isDefault,
                  });
                  setOpen(true);
                }}
              >
                <Pencil size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="flex size-11 items-center justify-center"
                aria-label={
                  category.archivedAt
                    ? `Restaurer ${category.name}`
                    : `Archiver ${category.name}`
                }
                disabled={isPending}
                onClick={() => archive(category)}
              >
                {category.archivedAt ? (
                  <RotateCcw size={18} aria-hidden="true" />
                ) : (
                  <Archive size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </article>
        ))}
        {categories.length === 0 ? (
          <p className="py-4 text-sm text-muted">Aucune catégorie.</p>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={editingId ? "Modifier la catégorie" : "Nouvelle catégorie"}
      >
        <form className="mt-4 grid gap-4" onSubmit={form.handleSubmit(submit)}>
          <label className="grid gap-1 text-sm font-medium">
            Nom
            <Input {...form.register("name")} />
            {form.formState.errors.name ? (
              <span className="text-sm text-danger">
                {form.formState.errors.name.message}
              </span>
            ) : null}
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" {...form.register("isDefault")} />
            Catégorie par défaut
          </label>
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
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
    </section>
  );
}
