import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { bookingsApi, formatApiErrorMessage } from "@/api/client";
import { InlineErrorAlert } from "@/components/AuthLayout";
import { DialogCloseButton } from "@/components/DialogCloseButton";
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
import { formatBookingId } from "@/lib/format";
import type { BookingWithEvent } from "@/types/api";

interface CancelBookingDialogProps {
  booking: BookingWithEvent;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancelled: () => void;
}

export function CancelBookingDialog({
  booking,
  open,
  onOpenChange,
  onCancelled,
}: CancelBookingDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const seatsLabel = `${booking.tickets} ${booking.tickets === 1 ? "seat" : "seats"}`;

  async function handleCancelBooking() {
    setError(null);
    setIsSubmitting(true);

    try {
      await bookingsApi.cancel(booking.id);
      toast.success("Booking cancelled", {
        description: `${seatsLabel} returned to ${booking.event.name}.`,
      });
      onCancelled();
      onOpenChange(false);
    } catch (err) {
      setError(formatApiErrorMessage(err, "Unable to cancel this booking. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-[400px]">
        <DialogCloseButton label="Close cancellation dialog" />

        <DialogHeader className="gap-2 pr-10">
          <DialogTitle className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em] text-on-surface">
            Cancel this booking?
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-[18px] text-on-surface-variant">
            Cancelling{" "}
            <span className="font-mono text-[12px] tabular-nums text-on-surface">
              {formatBookingId(booking.id)}
            </span>{" "}
            will return {seatsLabel} to {booking.event.name}. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <InlineErrorAlert message={error} />

        <DialogFooter>
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              className="h-9 text-[14px] leading-[20px] font-medium"
            >
              Keep Booking
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            onClick={handleCancelBooking}
            disabled={isSubmitting}
            className="h-9 text-[14px] leading-[20px] font-medium"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Cancelling...
              </>
            ) : (
              "Yes, Cancel"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
