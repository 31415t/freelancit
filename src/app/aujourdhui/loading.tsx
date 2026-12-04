export default function TodayLoading() {
  return (
    <main className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8">
      <div className="h-8 w-40 animate-pulse bg-surface" />
      <div className="mt-6 grid gap-3">
        <div className="h-24 animate-pulse border border-border bg-surface" />
        <div className="h-24 animate-pulse border border-border bg-surface" />
        <div className="h-24 animate-pulse border border-border bg-surface" />
      </div>
    </main>
  );
}
