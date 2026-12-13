export type Role = "USER" | "ADMIN";

export type EventCategory =
  | "CONCERT"
  | "CONFERENCE"
  | "SPORTS"
  | "THEATRE"
  | "WORKSHOP"
  | "OTHER";

export type BookingStatus = "CONFIRMED" | "CANCELLED";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface BookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  event?: BookingEventSummary;
}

export interface BookingWithEvent extends Booking {
  event: BookingEventSummary;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details: unknown;
}

export interface ApiErrorResponse {
  error: ApiErrorPayload;
}

export interface HealthResponse {
  status: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface EventResponse {
  event: Event;
}

export interface EventsResponse {
  events: Event[];
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: EventCategory | "";
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface BookTicketsInput {
  tickets: number;
}

export interface AddSeatsInput {
  seats: number;
}

export interface BookingResponse {
  booking: Booking;
}

export interface BookingsResponse {
  bookings: BookingWithEvent[];
}
