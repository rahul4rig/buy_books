export function BookCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate/10 bg-white p-3.5 shadow-xs">
      <div className="aspect-[3/4] w-full rounded-xl skeleton-shimmer mb-3" />
      <div className="h-4 w-3/4 rounded skeleton-shimmer mb-2" />
      <div className="h-3 w-1/2 rounded skeleton-shimmer mb-4" />
      <div className="h-9 w-full rounded-xl skeleton-shimmer" />
    </div>
  );
}

export function BookGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <BookCardSkeleton key={i} />
      ))}
    </div>
  );
}
