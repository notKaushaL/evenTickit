import { useState } from "react";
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
import type { Event } from "@/types/api";

interface DeleteEventDialogProps {
  event: Event;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
}

export function DeleteEventDialog({
  event,
  open,
  onOpenChange,
  onDeleted,
}: DeleteEventDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setError(null);
    setIsSubmitting(true);

    try {
      await eventsApi.remove(event.id);
      toast.success("Event deleted", {
        description: `${event.eventCode} · ${event.name}`,
      });
      onDeleted();
      onOpenChange(false);
    } catch (err) {
      setError(formatApiErrorMessage(err, "Unable to delete this event. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-[400px]">
        <DialogCloseButton label="Close delete event dialog" />

        <DialogHeader className="gap-2 pr-10">
          <DialogTitle className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em] text-on-surface">
            Delete this event?
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-[18px] text-on-surface-variant">
            This will permanently delete{" "}
            <span className="font-medium text-on-surface">{event.name}</span> (
            <span className="font-mono text-[12px] tabular-nums">{event.eventCode}</span>).
            Events with existing bookings cannot be deleted.
          </DialogDescription>
        </DialogHeader>

        <InlineErrorAlert message={error} />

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
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isSubmitting}
            className="h-8 px-3 text-[12px] leading-[16px] font-medium"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                Deleting...
              </>
            ) : (
              "Delete"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
