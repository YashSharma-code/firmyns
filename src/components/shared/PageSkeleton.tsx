import { SkeletonCard, SkeletonTable } from "./SkeletonLoaders";

/** Full page skeleton: stat cards + table. Use as Suspense fallback. */
export function PageSkeleton() {
  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between pb-2">
        <div className="space-y-2">
          <div className="h-6 w-48 rounded bg-muted animate-pulse" />
          <div className="h-3 w-64 rounded bg-muted/60 animate-pulse" />
        </div>
        <div className="h-9 w-28 rounded-lg bg-muted animate-pulse" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <SkeletonTable rows={6} cols={5} />
    </div>
  );
}

/** Compact skeleton for tab content loading */
export function TabSkeleton() {
  return (
    <div className="space-y-4 py-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SkeletonCard lines={2} />
        <SkeletonCard lines={2} />
        <SkeletonCard lines={2} />
      </div>
      <SkeletonTable rows={4} cols={4} />
    </div>
  );
}
