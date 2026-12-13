import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import { bookingsApi, formatApiErrorMessage } from "@/api/client";
import { InlineErrorAlert } from "@/components/AuthLayout";
import { BookingCardSkeleton } from "@/components/bookings/BookingCardSkeleton";
import { BookingTicketCard } from "@/components/bookings/BookingTicketCard";
import { CancelBookingDialog } from "@/components/bookings/CancelBookingDialog";
import { Button } from "@/components/ui/button";
import type { BookingWithEvent } from "@/types/api";

const SKELETON_CARDS = Array.from({ length: 3 }, (_, index) => index);

export function BookingsPage() {
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<BookingWithEvent | null>(null);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancelSession, setCancelSession] = useState(0);
  const requestIdRef = useRef(0);

  const loadBookings = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setIsLoading(true);
    setError(null);

    try {
      const response = await bookingsApi.listMine();
      if (requestIdRef.current !== requestId) return;
      setBookings(response.bookings);
    } catch (err) {
      if (requestIdRef.current !== requestId) return;
      setBookings([]);
      setError(formatApiErrorMessage(err, "Unable to load your bookings. Please try again."));
    } finally {
      if (requestIdRef.current === requestId) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const confirmedCount = bookings.filter((booking) => booking.status === "CONFIRMED").length;
  const cancelledCount = bookings.filter((booking) => booking.status === "CANCELLED").length;

  const countLabel = isLoading
    ? "Loading bookings"
    : error
      ? "Bookings unavailable"
      : `${confirmedCount} Confirmed · ${cancelledCount} Cancelled`;

  function handleCancel(booking: BookingWithEvent) {
    setSelectedBooking(booking);
    setCancelSession((current) => current + 1);
    setIsCancelOpen(true);
  }

  const handleCancelled = useCallback(() => {
    void loadBookings();
  }, [loadBookings]);

  return (
    <main className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-3 border-b border-outline pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="text-[28px] leading-[34px] font-semibold tracking-[-0.03em] text-on-surface">
              My Bookings
            </h1>
            <p className="text-[13px] leading-[18px] text-on-surface-variant">
              Review your reserved seats and manage upcoming plans.
            </p>
          </div>
          <p
            aria-live="polite"
            className="font-mono text-[12px] leading-[16px] uppercase tracking-[0.02em] tabular-nums text-muted-text"
          >
            {countLabel}
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-4">
          {error && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <div className="flex-1">
                <InlineErrorAlert message={error} />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => void loadBookings()}
                className="h-9 shrink-0 border-error-border bg-surface-card text-on-error hover:bg-error"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          )}

          {isLoading ? (
            SKELETON_CARDS.map((index) => <BookingCardSkeleton key={index} />)
          ) : error ? null : bookings.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-outline bg-surface-card p-10 text-center">
              <div className="flex size-10 items-center justify-center rounded-md bg-surface-muted text-on-surface-variant">
                <Ticket className="size-5" aria-hidden="true" />
              </div>
              <h2 className="text-[16px] leading-[22px] font-semibold tracking-[-0.015em] text-on-surface">
                No bookings yet
              </h2>
              <p className="max-w-[420px] text-[13px] leading-[18px] text-on-surface-variant">
                Reserve seats for an upcoming event and your ticket stubs will appear here.
              </p>
              <Button asChild variant="outline" size="sm" className="h-8">
                <Link to="/">Browse Events</Link>
              </Button>
            </div>
          ) : (
            bookings.map((booking) => (
              <BookingTicketCard key={booking.id} booking={booking} onCancel={handleCancel} />
            ))
          )}
        </div>
      </div>

      {selectedBooking && (
        <CancelBookingDialog
          key={`${selectedBooking.id}-${cancelSession}`}
          booking={selectedBooking}
          open={isCancelOpen}
          onOpenChange={setIsCancelOpen}
          onCancelled={handleCancelled}
        />
      )}
    </main>
  );
}
