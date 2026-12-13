import { CalendarDays, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatEventDateTime, formatPrice, hasEventStarted } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Event } from "@/types/api";

interface EventCardProps {
  event: Event;
  onBook: (event: Event) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const soldOut = event.seatsAvailable === 0;
  const started = hasEventStarted(event.dateTime);
  const bookable = !soldOut && !started;
  const lowSeats = !soldOut && event.seatsAvailable <= 10;
  const isFree = event.ticketPrice === 0;

  return (
    <article
      className={cn(
        "flex flex-col gap-4 rounded-lg border border-outline bg-surface-card p-6 transition-colors duration-120 ease-out",
        bookable && "hover:border-outline-hover",
      )}
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <Badge
            variant="secondary"
            className="rounded-md px-2 py-1 font-mono text-[11px] leading-[14px] tracking-[0.04em] tabular-nums"
          >
            {event.eventCode}
          </Badge>
          <Badge
            variant="outline"
            className="rounded-md border-outline bg-surface-tint px-2 py-1 font-mono text-[11px] leading-[14px] uppercase tracking-[0.04em] text-on-surface-variant"
          >
            {event.category}
          </Badge>
        </div>

        <h2 className="line-clamp-2 min-h-[44px] text-[16px] leading-[22px] font-semibold tracking-[-0.015em] text-on-surface">
          {event.name}
        </h2>
      </div>

      <div className="flex flex-col gap-2">
        <p className="flex items-start gap-2 text-[13px] leading-[18px] text-on-surface-variant">
          <MapPin className="mt-0.5 size-4 shrink-0 text-muted-text" aria-hidden="true" />
          <span>{event.venue}</span>
        </p>

        <p className="flex items-center gap-2 font-mono text-[12px] leading-[16px] tracking-[0.02em] tabular-nums text-on-surface-variant">
          <CalendarDays className="size-4 shrink-0 text-muted-text" aria-hidden="true" />
          <time dateTime={event.dateTime}>{formatEventDateTime(event.dateTime)}</time>
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {started ? (
            <Badge
              variant="outline"
              className="border-outline bg-surface-muted px-2 py-1 text-[11px] leading-[14px] font-medium text-on-surface-variant"
            >
              Started
            </Badge>
          ) : soldOut ? (
            <Badge
              variant="outline"
              className="border-error-border bg-error px-2 py-1 text-[11px] leading-[14px] font-medium text-on-error"
            >
              Sold Out
            </Badge>
          ) : lowSeats ? (
            <Badge
              variant="outline"
              className="border-warning-border bg-warning px-2 py-1 font-mono text-[11px] leading-[14px] tracking-[0.04em] tabular-nums text-on-warning"
            >
              {event.seatsAvailable} left
            </Badge>
          ) : null}
          {(!lowSeats || started) && (
            <span
              className={cn(
                "font-mono text-[12px] leading-[16px] tracking-[0.02em] tabular-nums",
                bookable ? "text-on-surface-variant" : "text-muted-text",
              )}
            >
              {event.seatsAvailable} {event.seatsAvailable === 1 ? "seat" : "seats"} left
            </span>
          )}
        </div>
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-outline pt-3">
        <div className="flex flex-col">
          <span
            className={cn(
              "font-mono text-[18px] leading-[24px] font-semibold tracking-[-0.02em] tabular-nums",
              bookable ? "text-on-surface" : "text-muted-text",
            )}
          >
            {formatPrice(event.ticketPrice)}
          </span>
          {isFree && (
            <span className="font-mono text-[11px] leading-[14px] uppercase tracking-[0.04em] text-muted-text">
              Free
            </span>
          )}
        </div>

        <Button
          type="button"
          disabled={!bookable}
          onClick={() => onBook(event)}
          className={cn(
            "h-9 px-4 text-[14px] leading-[20px] font-medium",
            !bookable &&
              "border border-outline bg-surface-muted text-muted-text disabled:opacity-100",
          )}
        >
          {soldOut ? "Sold Out" : started ? "Unavailable" : "Book"}
        </Button>
      </div>
    </article>
  );
}
