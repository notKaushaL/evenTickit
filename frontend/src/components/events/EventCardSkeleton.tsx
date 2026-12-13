export function EventCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-card p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="h-6 w-20 animate-pulse rounded bg-surface-muted" />
        <div className="h-6 w-24 animate-pulse rounded bg-surface-muted" />
      </div>

      <div className="flex flex-col gap-2">
        <div className="h-5 w-4/5 animate-pulse rounded bg-surface-muted" />
        <div className="h-5 w-3/5 animate-pulse rounded bg-surface-muted" />
      </div>

      <div className="flex flex-col gap-2">
        <div className="h-4 w-2/3 animate-pulse rounded bg-surface-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-surface-muted" />
        <div className="h-5 w-24 animate-pulse rounded bg-surface-muted" />
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-outline pt-3">
        <div className="h-6 w-24 animate-pulse rounded bg-surface-muted" />
        <div className="h-9 w-20 animate-pulse rounded bg-surface-muted" />
      </div>
    </div>
  );
}
