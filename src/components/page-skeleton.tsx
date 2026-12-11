export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-5 py-10 lg:px-10" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-64 rounded-lg bg-surface-2" />
      <div className="mt-3 h-4 w-96 max-w-full rounded bg-surface-2" />
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <div className="h-64 rounded-2xl bg-surface-2" />
        <div className="h-64 rounded-2xl bg-surface-2" />
      </div>
    </div>
  );
}
