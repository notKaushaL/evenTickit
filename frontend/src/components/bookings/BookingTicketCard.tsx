import { CalendarDays, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBookingId, formatEventDateTime, formatPrice, hasEventStarted } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BookingWithEvent } from "@/types/api";

interface BookingTicketCardProps {
  booking: BookingWithEvent;
  onCancel: (booking: BookingWithEvent) => void;
}

export function BookingTicketCard({ booking, onCancel }: BookingTicketCardProps) {
  const { event } = booking;
  const isCancelled = booking.status === "CANCELLED";
  const isConfirmed = booking.status === "CONFIRMED";
  const canCancel = isConfirmed && !hasEventStarted(event.dateTime);
  const mutedFigures = isCancelled ? "text-muted-text line-through" : "text-on-surface";

  return (
    <article className="overflow-hidden rounded-lg border border-outline bg-surface-card">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_280px]">
        <div className="flex flex-col justify-between gap-3 p-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={cn(
                  "px-2 py-1 text-[11px] leading-[14px] font-medium",
                  isConfirmed
                    ? "border-success-border bg-success text-on-success"
                    : "border-error-border bg-error text-on-error",
                )}
              >
                {isConfirmed ? "Confirmed" : "Cancelled"}
              </Badge>
              <Badge
                variant="secondary"
                className="bg-surface-muted px-2 py-1 font-mono text-[11px] leading-[14px] tracking-[0.04em] text-on-surface-variant"
              >
                {event.eventCode}
              </Badge>
            </div>

            <div className="flex flex-col gap-2">
              <h2 className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em] text-on-surface">
                {event.name}
              </h2>
              <p className="flex items-start gap-2 text-[13px] leading-[18px] text-on-surface-variant">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted-text" aria-hidden="true" />
                <span>{event.venue}</span>
              </p>
              <p className="flex items-center gap-2 font-mono text-[12px] leading-[16px] tracking-[0.02em] tabular-nums text-on-surface-variant">
                <CalendarDays className="size-4 shrink-0 text-muted-text" aria-hidden="true" />
                <time dateTime={event.dateTime}>{formatEventDateTime(event.dateTime)}</time>
              </p>
            </div>
          </div>

          <div className="border-t border-outline pt-2">
            <p className="font-mono text-[11px] leading-[14px] tracking-[0.04em] text-muted-text">
              Booked on {formatEventDateTime(booking.bookedAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-dashed border-perforation bg-surface-tint p-6 md:border-t-0 md:border-l">
          <div className="flex flex-col gap-1">
            <p className="text-[11px] leading-[14px] font-medium uppercase tracking-[0.02em] text-muted-text">
              Booking ID
            </p>
            <p
              className={cn(
                "font-mono text-[14px] leading-[20px] font-medium tabular-nums",
                isConfirmed ? "text-on-surface" : "text-muted-text",
              )}
            >
              {formatBookingId(booking.id)}
            </p>
          </div>

          <div className="flex flex-col gap-1">
            <p
              className={cn(
                "text-[13px] leading-[18px]",
                isCancelled ? mutedFigures : "text-on-surface-variant",
              )}
            >
              {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
            </p>
            <p
              className={cn(
                "font-mono text-[18px] leading-[24px] font-semibold tracking-[-0.02em] tabular-nums",
                isCancelled ? mutedFigures : "text-on-surface",
              )}
            >
              {formatPrice(booking.totalPrice)}
            </p>
          </div>

          <div>
            {canCancel ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => onCancel(booking)}
                aria-label={`Cancel booking for ${event.name}`}
                className="h-9 w-full border-outline bg-surface-card text-[14px] leading-[20px] font-medium hover:border-error-border hover:bg-error hover:text-on-error"
              >
                Cancel Booking
              </Button>
            ) : isCancelled ? (
              <p className="font-mono text-[11px] leading-[14px] uppercase tracking-[0.04em] text-muted-text">
                Cancelled
              </p>
            ) : (
              <p className="text-[13px] leading-[18px] text-muted-text">Event completed</p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
