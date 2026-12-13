export function BookingCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-lg border border-outline bg-surface-card"
    >
      <div className="grid grid-cols-1 md:grid-cols-[1fr_280px]">
        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-center gap-2">
            <div className="h-6 w-24 animate-pulse rounded bg-surface-muted" />
            <div className="h-6 w-20 animate-pulse rounded bg-surface-muted" />
          </div>
          <div className="flex flex-col gap-2">
            <div className="h-6 w-3/5 animate-pulse rounded bg-surface-muted" />
            <div className="h-4 w-2/5 animate-pulse rounded bg-surface-muted" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-surface-muted" />
          </div>
          <div className="border-t border-outline pt-2">
            <div className="h-3.5 w-48 animate-pulse rounded bg-surface-muted" />
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-dashed border-perforation bg-surface-tint p-6 md:border-t-0 md:border-l">
          <div className="flex flex-col gap-2">
            <div className="h-3.5 w-20 animate-pulse rounded bg-surface-muted" />
            <div className="h-5 w-28 animate-pulse rounded bg-surface-muted" />
          </div>
          <div className="flex flex-col gap-2">
            <div className="h-4 w-16 animate-pulse rounded bg-surface-muted" />
            <div className="h-6 w-24 animate-pulse rounded bg-surface-muted" />
          </div>
          <div className="h-9 w-full animate-pulse rounded bg-surface-muted" />
        </div>
      </div>
    </div>
  );
}
