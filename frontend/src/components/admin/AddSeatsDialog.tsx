import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { eventsApi, formatApiErrorMessage } from "@/api/client";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Event } from "@/types/api";

interface AddSeatsDialogProps {
  event: Event;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded: () => void;
}

export function AddSeatsDialog({
  event,
  open,
  onOpenChange,
  onAdded,
}: AddSeatsDialogProps) {
  const [seatsInput, setSeatsInput] = useState("1");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const parsedSeats = Number(seatsInput);
  const isValidSeats =
    seatsInput.trim() !== "" && Number.isSafeInteger(parsedSeats) && parsedSeats >= 1;
  const updatedTotal = event.seatsAvailable + (isValidSeats ? parsedSeats : 0);

  async function handleAddSeats(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    setServerError(null);

    if (!isValidSeats) {
      setFieldError("Enter a whole number of seats of at least 1.");
      return;
    }

    setFieldError(null);
    setIsSubmitting(true);

    try {
      await eventsApi.addSeats(event.id, { seats: parsedSeats });
      toast.success("Seats added", {
        description: `${parsedSeats} ${parsedSeats === 1 ? "seat" : "seats"} added to ${event.name}.`,
      });
      onAdded();
      onOpenChange(false);
    } catch (err) {
      setServerError(formatApiErrorMessage(err, "Unable to add seats. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-[400px]">
        <DialogCloseButton label="Close add seats dialog" />

        <DialogHeader className="gap-1 pr-10">
          <DialogTitle className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em] text-on-surface">
            Add Seats
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-[18px] text-on-surface-variant">
            Increase availability for {event.eventCode}.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-md border border-outline bg-surface p-3">
          <p className="text-[14px] leading-[20px] font-medium tracking-[-0.01em] text-on-surface">
            {event.name}
          </p>
          <p className="mt-1 font-mono text-[12px] leading-[16px] tracking-[0.02em] tabular-nums text-on-surface-variant">
            Current seats: {event.seatsAvailable}
          </p>
        </div>

        <form onSubmit={handleAddSeats} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="admin-add-seats"
              className="text-[12px] leading-[16px] font-medium text-on-surface"
            >
              Seats to add
            </Label>
            <Input
              id="admin-add-seats"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={seatsInput}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldError)}
              onChange={(changeEvent) => {
                setSeatsInput(changeEvent.target.value);
                setFieldError(null);
              }}
              className="h-9 font-mono text-[14px] tabular-nums"
            />
            {fieldError && (
              <p className="text-[12px] leading-[16px] text-on-error">{fieldError}</p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-outline pt-3">
            <span className="text-[12px] leading-[16px] font-medium text-on-surface-variant">
              Updated total
            </span>
            <span className="font-mono text-[18px] leading-[24px] font-semibold tracking-[-0.02em] tabular-nums text-on-surface">
              {updatedTotal} {updatedTotal === 1 ? "seat" : "seats"}
            </span>
          </div>

          <InlineErrorAlert message={serverError} />

          <DialogFooter>
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                className="h-8 px-3 text-[12px] leading-[16px] font-medium"
              >
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-8 px-3 text-[12px] leading-[16px] font-medium"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  Adding...
                </>
              ) : (
                "Add Seats"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
