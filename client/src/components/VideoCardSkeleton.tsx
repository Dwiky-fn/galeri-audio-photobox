export function VideoCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm">
      <div className="aspect-video w-full animate-pulse bg-stone-200" />
      <div className="space-y-2.5 p-4">
        <div className="flex items-center justify-between">
          <div className="h-5 w-28 animate-pulse rounded-md bg-stone-200" />
          <div className="h-4 w-10 animate-pulse rounded-full bg-stone-100" />
        </div>
        <div className="h-3.5 w-40 animate-pulse rounded-md bg-stone-100" />
      </div>
    </div>
  );
}
