import { useState } from "react";
import { Loader2, Minus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { eventsApi, formatApiErrorMessage } from "@/api/client";
import { InlineErrorAlert } from "@/components/AuthLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { formatEventDateTime, formatPrice } from "@/lib/format";
import type { Event } from "@/types/api";

interface BookTicketsDialogProps {
  event: Event;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBooked: () => void;
}

const summaryLabelClassName =
  "font-mono text-[10px] leading-[14px] uppercase tracking-[0.04em] text-muted-text";
const summaryValueClassName = "mt-1 text-[13px] leading-[18px] text-on-surface";

export function BookTicketsDialog({
  event,
  open,
  onOpenChange,
  onBooked,
}: BookTicketsDialogProps) {
  const [quantityInput, setQuantityInput] = useState("1");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxTickets = Math.max(1, event.seatsAvailable);
  const parsedQuantity = Number.parseInt(quantityInput, 10);
  const quantity = Number.isNaN(parsedQuantity)
    ? 1
    : Math.min(Math.max(parsedQuantity, 1), maxTickets);
  const totalPrice = quantity * event.ticketPrice;

  function setQuantity(next: number) {
    setQuantityInput(String(Math.min(Math.max(next, 1), maxTickets)));
    setError(null);
  }

  function handleQuantityChange(value: string) {
    const digits = value.replace(/\D/g, "");
    if (!digits) {
      return;
    }
    setQuantityInput(String(Math.min(Number(digits), maxTickets)));
    setError(null);
  }

  async function handleConfirmBooking() {
    setError(null);
    setIsSubmitting(true);

    try {
      await eventsApi.book(event.id, { tickets: quantity });
      toast.success("Booking confirmed", {
        description: `${quantity} ${quantity === 1 ? "ticket" : "tickets"} for ${event.name}.`,
      });
      setIsSubmitting(false);
      onBooked();
      onOpenChange(false);
    } catch (err) {
      setError(formatApiErrorMessage(err, "Unable to complete this booking. Please try again."));
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false}>
        <DialogHeader className="gap-2 pr-10">
          <Badge
            variant="secondary"
            className="w-fit rounded-md px-2 py-1 font-mono text-[11px] leading-[14px] tracking-[0.04em] tabular-nums"
          >
            {event.eventCode}
          </Badge>
          <DialogTitle className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em] text-on-surface">
            {event.name}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Book tickets for {event.name} at {event.venue}.
          </DialogDescription>
        </DialogHeader>

        <DialogClose asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Close booking dialog"
            className="absolute right-4 top-4 size-8 border-outline bg-surface-card"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </DialogClose>

        <dl className="grid grid-cols-2 overflow-hidden rounded-md border border-outline bg-surface">
          <div className="p-3">
            <dt className={summaryLabelClassName}>Venue</dt>
            <dd className={`${summaryValueClassName} break-words`}>{event.venue}</dd>
          </div>
          <div className="p-3">
            <dt className={summaryLabelClassName}>Date &amp; Time</dt>
            <dd className={`${summaryValueClassName} font-mono text-[12px] leading-[16px] tabular-nums`}>
              {formatEventDateTime(event.dateTime)}
            </dd>
          </div>
          <div className="border-t border-outline p-3">
            <dt className={summaryLabelClassName}>Unit Price</dt>
            <dd className={`${summaryValueClassName} font-mono text-[14px] leading-[20px] font-medium tabular-nums`}>
              {formatPrice(event.ticketPrice)}
            </dd>
          </div>
          <div className="border-t border-outline p-3">
            <dt className={summaryLabelClassName}>Availability</dt>
            <dd className={`${summaryValueClassName} font-mono text-[12px] leading-[16px] tabular-nums`}>
              {event.seatsAvailable} seats available
            </dd>
          </div>
        </dl>

        <div className="flex flex-col gap-2">
          <Label
            htmlFor="book-ticket-quantity"
            className="text-[14px] leading-[20px] font-medium text-on-surface"
          >
            Tickets
          </Label>
          <div className="inline-flex h-9 w-fit items-stretch overflow-hidden rounded-md border border-outline bg-surface-card">
            <button
              type="button"
              aria-label="Decrease ticket quantity"
              onClick={() => setQuantity(quantity - 1)}
              disabled={quantity <= 1 || isSubmitting}
              className="flex w-9 items-center justify-center border-r border-outline text-on-surface transition-colors duration-120 ease-out hover:bg-surface-muted disabled:cursor-not-allowed disabled:text-muted-text"
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <input
              id="book-ticket-quantity"
              type="number"
              inputMode="numeric"
              min={1}
              max={maxTickets}
              value={quantityInput}
              disabled={isSubmitting}
              onChange={(event) => handleQuantityChange(event.target.value)}
              onBlur={() => setQuantityInput(String(quantity))}
              className="h-full w-12 border-0 bg-transparent text-center font-mono text-[14px] leading-[20px] font-medium tabular-nums text-on-surface outline-none [appearance:textfield] disabled:cursor-not-allowed disabled:text-muted-text [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button
              type="button"
              aria-label="Increase ticket quantity"
              onClick={() => setQuantity(quantity + 1)}
              disabled={quantity >= maxTickets || isSubmitting}
              className="flex w-9 items-center justify-center border-l border-outline text-on-surface transition-colors duration-120 ease-out hover:bg-surface-muted disabled:cursor-not-allowed disabled:text-muted-text"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>
          <p className="text-[13px] leading-[18px] text-muted-text">
            Up to {maxTickets} {maxTickets === 1 ? "ticket" : "tickets"} per booking.
          </p>
        </div>

        <div className="border-t border-outline pt-3">
          <div className="font-mono text-[12px] leading-[16px] tabular-nums text-on-surface-variant">
            {quantity} × {formatPrice(event.ticketPrice)}
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 border-t border-outline pt-2">
            <span className="text-[14px] leading-[20px] font-medium text-on-surface">Total</span>
            <span className="font-mono text-[18px] leading-[24px] font-semibold tracking-[-0.02em] tabular-nums text-on-surface">
              {formatPrice(totalPrice)}
            </span>
          </div>
          <p className="mt-2 text-[13px] leading-[18px] text-muted-text">
            Price is locked at the time of booking.
          </p>
        </div>

        <InlineErrorAlert message={error} />

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" className="h-9">
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            onClick={handleConfirmBooking}
            disabled={isSubmitting || event.seatsAvailable === 0}
            className="h-9"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Booking...
              </>
            ) : (
              "Confirm Booking"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
