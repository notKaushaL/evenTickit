import {
  toPublicBooking,
  toPublicBookingWithEvent,
  type BookingRepository,
  type PublicBooking,
  type PublicBookingWithEvent,
} from "./bookings.repository.js";

export class BookingsService {
  constructor(private readonly bookingsRepo: BookingRepository) {}

  async book(userId: string, eventId: string, tickets: number): Promise<PublicBooking> {
    const booking = await this.bookingsRepo.book(userId, eventId, tickets, new Date());
    return toPublicBooking(booking);
  }

  async listMine(userId: string): Promise<PublicBookingWithEvent[]> {
    const bookings = await this.bookingsRepo.findForUser(userId);
    return bookings.map(toPublicBookingWithEvent);
  }
}
