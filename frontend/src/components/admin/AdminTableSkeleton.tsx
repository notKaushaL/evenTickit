const SKELETON_ROWS = Array.from({ length: 5 }, (_, index) => index);

export function AdminTableSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-lg border border-outline bg-surface-card"
    >
      <div className="flex items-center gap-6 border-b border-outline bg-surface-muted/60 px-4 py-3">
        <div className="h-3 w-10 animate-pulse rounded bg-surface-muted" />
        <div className="h-3 w-28 animate-pulse rounded bg-surface-muted" />
        <div className="h-3 w-24 animate-pulse rounded bg-surface-muted" />
        <div className="h-3 w-16 animate-pulse rounded bg-surface-muted" />
        <div className="h-3 w-28 animate-pulse rounded bg-surface-muted" />
        <div className="ml-auto h-3 w-24 animate-pulse rounded bg-surface-muted" />
      </div>

      {SKELETON_ROWS.map((index) => (
        <div
          key={index}
          className="flex items-center gap-6 border-b border-outline px-4 py-3 last:border-0"
        >
          <div className="h-4 w-16 animate-pulse rounded bg-surface-muted" />
          <div className="h-4 w-40 animate-pulse rounded bg-surface-muted" />
          <div className="h-4 w-28 animate-pulse rounded bg-surface-muted" />
          <div className="h-4 w-16 animate-pulse rounded bg-surface-muted" />
          <div className="h-4 w-32 animate-pulse rounded bg-surface-muted" />
          <div className="ml-auto h-7 w-40 animate-pulse rounded bg-surface-muted" />
        </div>
      ))}
    </div>
  );
}
