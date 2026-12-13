import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, RefreshCw } from "lucide-react";
import { eventsApi, formatApiErrorMessage } from "@/api/client";
import { InlineErrorAlert } from "@/components/AuthLayout";
import { BookTicketsDialog } from "@/components/events/BookTicketsDialog";
import { EventCard } from "@/components/events/EventCard";
import { EventCardSkeleton } from "@/components/events/EventCardSkeleton";
import { EventsFilterForm } from "@/components/events/EventsFilterForm";
import { Button } from "@/components/ui/button";
import { EMPTY_FILTER_DRAFT, type EventFilterDraft } from "@/lib/eventFilters";
import type { Event, EventSearchParams } from "@/types/api";

const SKELETON_CARDS = Array.from({ length: 6 }, (_, index) => index);

function toIsoStartOfDay(value: string): string {
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

function toIsoEndOfDay(value: string): string {
  const date = new Date(`${value}T23:59:59.999Z`);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

function parsePriceFilter(value: string): number | undefined {
  if (value.trim() === "") {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function buildFilters(draft: EventFilterDraft): EventSearchParams {
  const filters: EventSearchParams = {};

  const name = draft.name.trim();
  if (name) filters.name = name;

  const venue = draft.venue.trim();
  if (venue) filters.venue = venue;

  if (draft.category !== "ALL") filters.category = draft.category;

  if (draft.from) filters.from = toIsoStartOfDay(draft.from);
  if (draft.to) filters.to = toIsoEndOfDay(draft.to);

  const minPrice = parsePriceFilter(draft.minPrice);
  if (minPrice !== undefined) filters.minPrice = minPrice;

  const maxPrice = parsePriceFilter(draft.maxPrice);
  if (maxPrice !== undefined) filters.maxPrice = maxPrice;

  return filters;
}

export function EventsPage() {
  const [draft, setDraft] = useState<EventFilterDraft>(EMPTY_FILTER_DRAFT);
  const [filters, setFilters] = useState<EventSearchParams>({});
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingSession, setBookingSession] = useState(0);
  const requestIdRef = useRef(0);

  const hasFilters = Object.keys(filters).length > 0;

  const loadEvents = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setIsLoading(true);
    setError(null);

    try {
      const response =
        Object.keys(filters).length > 0
          ? await eventsApi.search(filters)
          : await eventsApi.list();

      if (requestIdRef.current !== requestId) return;
      setEvents(response.events);
    } catch (err) {
      if (requestIdRef.current !== requestId) return;
      setEvents([]);
      setError(formatApiErrorMessage(err, "Unable to load events. Please try again."));
    } finally {
      if (requestIdRef.current === requestId) {
        setIsLoading(false);
      }
    }
  }, [filters]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleBooked = useCallback(() => {
    void loadEvents();
  }, [loadEvents]);

  function handleSearch() {
    setFilters(buildFilters(draft));
  }

  function handleReset() {
    setDraft(EMPTY_FILTER_DRAFT);
    setFilters({});
  }

  function handleBook(event: Event) {
    setSelectedEvent(event);
    setBookingSession((current) => current + 1);
    setIsBookingOpen(true);
  }

  const eventCountLabel = isLoading
    ? "Loading events"
    : error
      ? "Events unavailable"
      : `${events.length} ${events.length === 1 ? "event" : "events"}`;

  return (
    <main className="flex flex-1 flex-col">
      <section className="border-b border-outline bg-surface bg-dot-pattern">
        <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-1">
              <h1 className="text-[28px] leading-[34px] font-semibold tracking-[-0.03em] text-on-surface">
                Upcoming Events
              </h1>
              <p className="text-[13px] leading-[18px] text-on-surface-variant">
                Find your next experience and reserve a seat.
              </p>
            </div>
            <p
              aria-live="polite"
              className="font-mono text-[12px] leading-[16px] uppercase tracking-[0.02em] tabular-nums text-muted-text"
            >
              {eventCountLabel}
            </p>
          </div>

          <EventsFilterForm
            draft={draft}
            onChange={setDraft}
            onSubmit={handleSearch}
            onReset={handleReset}
          />
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6">
        {error && (
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start">
            <div className="flex-1">
              <InlineErrorAlert message={error} />
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadEvents()}
              className="h-9 shrink-0 border-error-border bg-surface-card text-on-error hover:bg-error"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SKELETON_CARDS.map((index) => (
              <EventCardSkeleton key={index} />
            ))}
          </div>
        ) : error ? null : events.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-outline bg-surface-card p-10 text-center">
            <div className="flex size-10 items-center justify-center rounded-md bg-surface-muted text-on-surface-variant">
              <CalendarDays className="size-5" aria-hidden="true" />
            </div>
            <h2 className="text-[16px] leading-[22px] font-semibold tracking-[-0.015em] text-on-surface">
              {hasFilters ? "No events match your filters" : "No upcoming events"}
            </h2>
            <p className="max-w-[420px] text-[13px] leading-[18px] text-on-surface-variant">
              {hasFilters
                ? "Try a broader date range or clear the filters to see all upcoming events."
                : "New events will appear here as soon as they are published. Check back soon."}
            </p>
            {hasFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="h-8"
              >
                Reset filters
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={handleBook} />
            ))}
          </div>
        )}
      </div>

      {selectedEvent && (
        <BookTicketsDialog
          key={`${selectedEvent.id}-${bookingSession}`}
          event={selectedEvent}
          open={isBookingOpen}
          onOpenChange={setIsBookingOpen}
          onBooked={handleBooked}
        />
      )}
    </main>
  );
}
