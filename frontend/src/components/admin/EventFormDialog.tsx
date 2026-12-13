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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EVENT_CATEGORY_OPTIONS } from "@/lib/eventCategories";
import { toDateTimeLocalValue } from "@/lib/format";
import type { CreateEventInput, Event, EventCategory } from "@/types/api";

interface EventFormDialogProps {
  mode: "create" | "edit";
  event?: Event;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

type EventFormField =
  | "eventCode"
  | "name"
  | "venue"
  | "dateTime"
  | "ticketPrice"
  | "seatsAvailable";

const inputClassName = "h-8 text-[14px]";
const fieldLabelClassName = "text-[12px] leading-[16px] font-medium text-on-surface";
const fieldErrorClassName = "text-[12px] leading-[16px] text-on-error";

export function EventFormDialog({
  mode,
  event,
  open,
  onOpenChange,
  onSaved,
}: EventFormDialogProps) {
  const [eventCode, setEventCode] = useState(event?.eventCode ?? "");
  const [name, setName] = useState(event?.name ?? "");
  const [venue, setVenue] = useState(event?.venue ?? "");
  const [category, setCategory] = useState<EventCategory>(event?.category ?? "CONCERT");
  const [dateTime, setDateTime] = useState(
    event ? toDateTimeLocalValue(event.dateTime) : "",
  );
  const [ticketPrice, setTicketPrice] = useState(
    event ? String(event.ticketPrice) : "",
  );
  const [seatsAvailable, setSeatsAvailable] = useState(
    event ? String(event.seatsAvailable) : "",
  );
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<EventFormField, string>>
  >({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isCreate = mode === "create";

  function clearFieldError(field: EventFormField) {
    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    setServerError(null);

    const nextErrors: Partial<Record<EventFormField, string>> = {};
    const parsedDate = new Date(dateTime);
    const parsedPrice = Number(ticketPrice);
    const parsedSeats = Number(seatsAvailable);

    if (!eventCode.trim()) {
      nextErrors.eventCode = "Event code is required.";
    }
    if (!name.trim()) {
      nextErrors.name = "Event name is required.";
    }
    if (!venue.trim()) {
      nextErrors.venue = "Venue is required.";
    }
    if (!dateTime) {
      nextErrors.dateTime = "Date and time are required.";
    } else if (Number.isNaN(parsedDate.getTime())) {
      nextErrors.dateTime = "Enter a valid date and time.";
    } else if (isCreate && parsedDate.getTime() <= Date.now()) {
      nextErrors.dateTime = "Choose a date and time in the future.";
    }
    if (!ticketPrice.trim() || !Number.isFinite(parsedPrice)) {
      nextErrors.ticketPrice = "Enter a valid ticket price.";
    } else if (parsedPrice < 0) {
      nextErrors.ticketPrice = "Ticket price cannot be negative.";
    }
    if (!seatsAvailable.trim() || !Number.isInteger(parsedSeats)) {
      nextErrors.seatsAvailable = "Enter a whole number of seats.";
    } else if (parsedSeats < 0) {
      nextErrors.seatsAvailable = "Seats cannot be negative.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    const payload: CreateEventInput = {
      eventCode: eventCode.trim(),
      name: name.trim(),
      venue: venue.trim(),
      category,
      dateTime: parsedDate.toISOString(),
      ticketPrice: parsedPrice,
      seatsAvailable: parsedSeats,
    };

    try {
      if (isCreate) {
        await eventsApi.create(payload);
      } else if (event) {
        await eventsApi.update(event.id, payload);
      }

      toast.success(isCreate ? "Event created" : "Event updated", {
        description: `${payload.eventCode.toUpperCase()} · ${payload.name}`,
      });
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setServerError(
        formatApiErrorMessage(err, "Unable to save this event. Please try again."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-[520px]"
      >
        <DialogCloseButton label="Close event dialog" />

        <DialogHeader className="gap-1 pr-10">
          <DialogTitle className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em] text-on-surface">
            {isCreate ? "New Event" : "Edit Event"}
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-[18px] text-on-surface-variant">
            {isCreate
              ? "Publish a new event to the upcoming catalog."
              : "Update event details, pricing, or available seats."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="admin-event-code" className={fieldLabelClassName}>
              Event Code
            </Label>
            <Input
              id="admin-event-code"
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              placeholder="CONF-01"
              value={eventCode}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.eventCode)}
              aria-describedby="admin-event-code-hint"
              onChange={(changeEvent) => {
                setEventCode(changeEvent.target.value);
                clearFieldError("eventCode");
              }}
              className={`${inputClassName} font-mono text-[12px] uppercase tracking-[0.02em]`}
            />
            {fieldErrors.eventCode ? (
              <p id="admin-event-code-hint" className={fieldErrorClassName}>
                {fieldErrors.eventCode}
              </p>
            ) : (
              <p id="admin-event-code-hint" className="text-[12px] leading-[16px] text-muted-text">
                Auto-uppercased on save
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="admin-event-name" className={fieldLabelClassName}>
              Event Name
            </Label>
            <Input
              id="admin-event-name"
              type="text"
              placeholder="Spring Design Summit"
              value={name}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.name)}
              onChange={(changeEvent) => {
                setName(changeEvent.target.value);
                clearFieldError("name");
              }}
              className={inputClassName}
            />
            {fieldErrors.name && <p className={fieldErrorClassName}>{fieldErrors.name}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="admin-event-venue" className={fieldLabelClassName}>
              Venue
            </Label>
            <Input
              id="admin-event-venue"
              type="text"
              placeholder="Grand Hall, 42 Mercer Street"
              value={venue}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.venue)}
              onChange={(changeEvent) => {
                setVenue(changeEvent.target.value);
                clearFieldError("venue");
              }}
              className={inputClassName}
            />
            {fieldErrors.venue && <p className={fieldErrorClassName}>{fieldErrors.venue}</p>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="admin-event-category" className={fieldLabelClassName}>
                Category
              </Label>
              <Select
                value={category}
                onValueChange={(value) => setCategory(value as EventCategory)}
                disabled={isSubmitting}
              >
                <SelectTrigger id="admin-event-category" className="h-8 w-full text-[14px]">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_CATEGORY_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="admin-event-date" className={fieldLabelClassName}>
                Date &amp; Time
              </Label>
              <Input
                id="admin-event-date"
                type="datetime-local"
                value={dateTime}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.dateTime)}
                onChange={(changeEvent) => {
                  setDateTime(changeEvent.target.value);
                  clearFieldError("dateTime");
                }}
                className={`${inputClassName} font-mono text-[12px] tabular-nums`}
              />
              {fieldErrors.dateTime && (
                <p className={fieldErrorClassName}>{fieldErrors.dateTime}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="admin-event-price" className={fieldLabelClassName}>
                Ticket Price ($)
              </Label>
              <Input
                id="admin-event-price"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                placeholder="49.00"
                value={ticketPrice}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.ticketPrice)}
                onChange={(changeEvent) => {
                  setTicketPrice(changeEvent.target.value);
                  clearFieldError("ticketPrice");
                }}
                className={`${inputClassName} font-mono text-[12px] tabular-nums`}
              />
              {fieldErrors.ticketPrice && (
                <p className={fieldErrorClassName}>{fieldErrors.ticketPrice}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="admin-event-seats" className={fieldLabelClassName}>
                Seats Available
              </Label>
              <Input
                id="admin-event-seats"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                placeholder="120"
                value={seatsAvailable}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.seatsAvailable)}
                onChange={(changeEvent) => {
                  setSeatsAvailable(changeEvent.target.value);
                  clearFieldError("seatsAvailable");
                }}
                className={`${inputClassName} font-mono text-[12px] tabular-nums`}
              />
              {fieldErrors.seatsAvailable && (
                <p className={fieldErrorClassName}>{fieldErrors.seatsAvailable}</p>
              )}
            </div>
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
                  Saving...
                </>
              ) : (
                "Save Event"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
