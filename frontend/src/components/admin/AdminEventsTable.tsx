import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatEventDate, formatEventTime, formatPrice } from "@/lib/format";
import type { Event } from "@/types/api";

interface AdminEventsTableProps {
  events: Event[];
  onAddSeats: (event: Event) => void;
  onEdit: (event: Event) => void;
  onDelete: (event: Event) => void;
}

export function AdminEventsTable({
  events,
  onAddSeats,
  onEdit,
  onDelete,
}: AdminEventsTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-outline bg-surface-card">
      <Table className="min-w-[980px] text-[14px]">
        <TableHeader className="bg-surface-muted/60">
          <TableRow className="hover:bg-transparent">
            <TableHead scope="col" className="h-10 px-4 text-[12px] leading-[16px] font-medium text-on-surface-variant">
              Code
            </TableHead>
            <TableHead scope="col" className="h-10 px-4 text-[12px] leading-[16px] font-medium text-on-surface-variant">
              Event Name
            </TableHead>
            <TableHead scope="col" className="h-10 px-4 text-[12px] leading-[16px] font-medium text-on-surface-variant">
              Venue
            </TableHead>
            <TableHead scope="col" className="h-10 px-4 text-[12px] leading-[16px] font-medium text-on-surface-variant">
              Category
            </TableHead>
            <TableHead scope="col" className="h-10 px-4 text-[12px] leading-[16px] font-medium text-on-surface-variant">
              Date &amp; Time
            </TableHead>
            <TableHead scope="col" className="h-10 px-4 text-right text-[12px] leading-[16px] font-medium text-on-surface-variant">
              Price
            </TableHead>
            <TableHead scope="col" className="h-10 px-4 text-right text-[12px] leading-[16px] font-medium text-on-surface-variant">
              Seats
            </TableHead>
            <TableHead scope="col" className="h-10 px-4 text-right text-[12px] leading-[16px] font-medium text-on-surface-variant">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {events.map((event) => {
            const seats = event.seatsAvailable;
            const seatDotClass =
              seats === 0 ? "bg-on-error" : seats <= 10 ? "bg-on-warning" : null;

            return (
              <TableRow key={event.id}>
                <TableCell className="px-4 py-3 font-mono text-[12px] leading-[16px] tracking-[0.02em] tabular-nums text-on-surface-variant">
                  {event.eventCode}
                </TableCell>
                <TableCell className="px-4 py-3 text-[14px] leading-[20px] font-medium tracking-[-0.01em] text-on-surface">
                  {event.name}
                </TableCell>
                <TableCell className="max-w-[160px] truncate px-4 py-3 text-[13px] leading-[18px] text-on-surface-variant">
                  {event.venue}
                </TableCell>
                <TableCell className="px-4 py-3">
                  <span className="font-mono text-[11px] leading-[14px] uppercase tracking-[0.04em] text-muted-text">
                    {event.category}
                  </span>
                </TableCell>
                <TableCell className="px-4 py-3 font-mono text-[12px] leading-[16px] tracking-[0.02em] tabular-nums text-on-surface-variant">
                  <time dateTime={event.dateTime} className="flex flex-col">
                    <span>{formatEventDate(event.dateTime)}</span>
                    <span className="text-muted-text">{formatEventTime(event.dateTime)}</span>
                  </time>
                </TableCell>
                <TableCell className="px-4 py-3 text-right font-mono text-[14px] leading-[20px] font-medium tabular-nums text-on-surface">
                  {formatPrice(event.ticketPrice)}
                </TableCell>
                <TableCell className="px-4 py-3 text-right">
                  <span className="inline-flex items-center justify-end gap-1.5 font-mono text-[14px] leading-[20px] font-medium tabular-nums text-on-surface">
                    {seatDotClass && (
                      <span
                        aria-hidden="true"
                        className={`size-1.5 rounded-full ${seatDotClass}`}
                      />
                    )}
                    {seats}
                  </span>
                </TableCell>
                <TableCell className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onAddSeats(event)}
                      className="h-7 px-2 font-mono text-[11px] leading-[14px] tracking-[0.04em]"
                    >
                      + Seats
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(event)}
                      className="h-7 px-2 text-[12px] leading-[16px] font-medium"
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onDelete(event)}
                      className="h-7 px-2 text-[12px] leading-[16px] font-medium text-on-surface-variant hover:border-error-border hover:bg-error hover:text-on-error"
                    >
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
