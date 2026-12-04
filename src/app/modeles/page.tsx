import { listCategories } from "@/features/categories/queries";
import { CategoryList } from "@/features/categories/components/category-list";
import { TemplateList } from "@/features/templates/components/template-list";
import { listTemplates } from "@/features/templates/queries";

export default async function TemplatesPage() {
  const [templates, categories] = await Promise.all([
    listTemplates(true),
    listCategories(true),
  ]);
  return (
    <main className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8">
      <h1 className="text-2xl font-semibold">Modèles de projet</h1>
      <div className="mt-6">
        <TemplateList
          initialTemplates={templates}
          initialCategories={categories}
        />
        <CategoryList initialCategories={categories} />
      </div>
    </main>
  );
}
