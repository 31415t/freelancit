"use client";

export default function TodayError({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8">
      <h1 className="text-2xl font-semibold">Aujourd&apos;hui</h1>
      <p className="mt-4 text-sm text-danger">
        Impossible de charger le suivi quotidien.
      </p>
      <button
        type="button"
        className="mt-4 border border-border px-4"
        onClick={reset}
      >
        Réessayer
      </button>
    </main>
  );
}
