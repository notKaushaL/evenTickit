import { hasEventStarted } from "@/lib/format";
import type { Event } from "@/types/api";

interface AdminStatsBarProps {
  events: Event[];
  isLoading: boolean;
}

export function AdminStatsBar({ events, isLoading }: AdminStatsBarProps) {
  const upcoming = events.filter((event) => !hasEventStarted(event.dateTime)).length;
  const openSeats = events.reduce((total, event) => total + event.seatsAvailable, 0);
  const soldOut = events.filter((event) => event.seatsAvailable === 0).length;

  const stats = [
    { label: "Total Events", value: events.length },
    { label: "Upcoming", value: upcoming },
    { label: "Open Seats", value: openSeats },
    { label: "Sold Out", value: soldOut },
  ];

  return (
    <div
      aria-live="polite"
      className="grid grid-cols-2 gap-4 lg:grid-cols-4"
    >
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="flex flex-col gap-1 rounded-lg border border-outline bg-surface-card p-4"
        >
          <span className="text-[12px] leading-[16px] font-medium text-on-surface-variant">
            {stat.label}
          </span>
          {isLoading ? (
            <span
              aria-hidden="true"
              className="mt-1 h-6 w-14 animate-pulse rounded bg-surface-muted"
            />
          ) : (
            <span className="font-mono text-[18px] leading-[24px] font-semibold tracking-[-0.02em] tabular-nums text-on-surface">
              {stat.value}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
