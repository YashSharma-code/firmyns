import { cn } from "@/lib/utils";

interface SkeletonCardProps {
  className?: string;
  lines?: number;
}

export function SkeletonCard({ className, lines = 3 }: SkeletonCardProps) {
  return (
    <div className={cn("rounded-xl border bg-card p-5 space-y-3 animate-pulse", className)}>
      <div className="flex items-center justify-between">
        <div className="h-3 w-24 rounded bg-muted" />
        <div className="h-10 w-10 rounded-xl bg-muted" />
      </div>
      <div className="h-7 w-32 rounded bg-muted" />
      {Array.from({ length: lines - 1 }).map((_, i) => (
        <div key={i} className="h-3 rounded bg-muted" style={{ width: `${70 - i * 15}%` }} />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 4, className }: { rows?: number; cols?: number; className?: string }) {
  return (
    <div className={cn("rounded-xl border bg-card overflow-hidden animate-pulse", className)}>
      {/* Header */}
      <div className="flex gap-4 px-4 py-3 border-b bg-muted/30">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3 rounded bg-muted flex-1" />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 px-4 py-3 border-b last:border-0">
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="h-3 rounded bg-muted/60 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}
