interface PlaceholderPageProps {
  title: string;
  description?: string;
}

export function PlaceholderPage({
  title,
  description = "Cette section sera disponible à l'étape suivante.",
}: PlaceholderPageProps) {
  return (
    <main className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted">{description}</p>
      <section className="mt-6 min-h-32 border border-border bg-surface p-4">
        <p className="text-sm text-muted">Contenu à venir</p>
      </section>
    </main>
  );
}
