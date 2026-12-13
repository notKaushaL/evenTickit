import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, Plus, RefreshCw } from "lucide-react";
import { eventsApi, formatApiErrorMessage } from "@/api/client";
import { InlineErrorAlert } from "@/components/AuthLayout";
import { AddSeatsDialog } from "@/components/admin/AddSeatsDialog";
import { AdminEventsTable } from "@/components/admin/AdminEventsTable";
import { AdminStatsBar } from "@/components/admin/AdminStatsBar";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { DeleteEventDialog } from "@/components/admin/DeleteEventDialog";
import { EventFormDialog } from "@/components/admin/EventFormDialog";
import { Button } from "@/components/ui/button";
import type { Event } from "@/types/api";

export function AdminPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [formEvent, setFormEvent] = useState<Event | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formSession, setFormSession] = useState(0);

  const [seatsEvent, setSeatsEvent] = useState<Event | null>(null);
  const [isSeatsOpen, setIsSeatsOpen] = useState(false);
  const [seatsSession, setSeatsSession] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState<Event | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteSession, setDeleteSession] = useState(0);

  const loadEvents = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setIsLoading(true);
    setError(null);

    try {
      const response = await eventsApi.list();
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
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleEventsChanged = useCallback(() => {
    void loadEvents();
  }, [loadEvents]);

  function openCreateDialog() {
    setFormEvent(null);
    setFormMode("create");
    setFormSession((current) => current + 1);
    setIsFormOpen(true);
  }

  function openEditDialog(event: Event) {
    setFormEvent(event);
    setFormMode("edit");
    setFormSession((current) => current + 1);
    setIsFormOpen(true);
  }

  function openAddSeatsDialog(event: Event) {
    setSeatsEvent(event);
    setSeatsSession((current) => current + 1);
    setIsSeatsOpen(true);
  }

  function openDeleteDialog(event: Event) {
    setDeleteTarget(event);
    setDeleteSession((current) => current + 1);
    setIsDeleteOpen(true);
  }

  return (
    <main className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="text-[28px] leading-[34px] font-semibold tracking-[-0.03em] text-on-surface">
              Manage Events
            </h1>
            <p className="text-[13px] leading-[18px] text-on-surface-variant">
              Create events, adjust availability, and manage the catalog.
            </p>
          </div>
          <Button
            type="button"
            onClick={openCreateDialog}
            className="h-9 w-fit text-[14px] leading-[20px] font-medium"
          >
            <Plus className="size-4" aria-hidden="true" />
            New Event
          </Button>
        </div>

        <div className="mt-6">
          <AdminStatsBar events={events} isLoading={isLoading} />
        </div>

        <div className="mt-6">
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
            <AdminTableSkeleton />
          ) : error ? null : events.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-outline bg-surface-card p-10 text-center">
              <div className="flex size-10 items-center justify-center rounded-md bg-surface-muted text-on-surface-variant">
                <CalendarDays className="size-5" aria-hidden="true" />
              </div>
              <h2 className="text-[16px] leading-[22px] font-semibold tracking-[-0.015em] text-on-surface">
                No events to manage
              </h2>
              <p className="max-w-[420px] text-[13px] leading-[18px] text-on-surface-variant">
                Publish your first event to start selling seats and tracking availability.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={openCreateDialog}
                className="h-8"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Create Event
              </Button>
            </div>
          ) : (
            <AdminEventsTable
              events={events}
              onAddSeats={openAddSeatsDialog}
              onEdit={openEditDialog}
              onDelete={openDeleteDialog}
            />
          )}
        </div>
      </div>

      {formMode && (
        <EventFormDialog
          key={`${formMode}-${formEvent?.id ?? "new"}-${formSession}`}
          mode={formMode}
          event={formEvent ?? undefined}
          open={isFormOpen}
          onOpenChange={setIsFormOpen}
          onSaved={handleEventsChanged}
        />
      )}

      {seatsEvent && (
        <AddSeatsDialog
          key={`${seatsEvent.id}-${seatsSession}`}
          event={seatsEvent}
          open={isSeatsOpen}
          onOpenChange={setIsSeatsOpen}
          onAdded={handleEventsChanged}
        />
      )}

      {deleteTarget && (
        <DeleteEventDialog
          key={`${deleteTarget.id}-${deleteSession}`}
          event={deleteTarget}
          open={isDeleteOpen}
          onOpenChange={setIsDeleteOpen}
          onDeleted={handleEventsChanged}
        />
      )}
    </main>
  );
}
