import { z } from "zod";

const eventCategorySchema = z.enum([
  "CONCERT",
  "CONFERENCE",
  "SPORTS",
  "THEATRE",
  "WORKSHOP",
  "OTHER",
]);

const eventFields = {
  eventCode: z.string().trim().min(1, "eventCode is required").toUpperCase(),
  name: z.string().trim().min(1, "name is required"),
  venue: z.string().trim().min(1, "venue is required"),
  category: z.string().trim().toUpperCase().pipe(eventCategorySchema),
  dateTime: z.coerce.date(),
  ticketPrice: z.number().nonnegative("ticketPrice must be greater than or equal to 0"),
  seatsAvailable: z
    .number()
    .int("seatsAvailable must be an integer")
    .nonnegative("seatsAvailable must be greater than or equal to 0"),
};

export const createEventSchema = z.object({
  ...eventFields,
  dateTime: eventFields.dateTime.refine(
    (value) => value.getTime() > Date.now(),
    "dateTime must be in the future",
  ),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, "At least one field must be provided");

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const searchEventsQuerySchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.string().trim().toUpperCase().pipe(eventCategorySchema).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
  })
  .refine(
    (query) =>
      query.from === undefined ||
      query.to === undefined ||
      query.from.getTime() <= query.to.getTime(),
    { message: "from must be before or equal to to", path: ["from"] },
  )
  .refine(
    (query) =>
      query.minPrice === undefined ||
      query.maxPrice === undefined ||
      query.minPrice <= query.maxPrice,
    { message: "minPrice must be less than or equal to maxPrice", path: ["minPrice"] },
  );

export type SearchEventsInput = z.infer<typeof searchEventsQuerySchema>;

const addSeatsSchema = z.object({
  seats: z
    .number()
    .int("seats must be an integer")
    .positive("seats must be at least 1")
    .refine(Number.isSafeInteger, "seats must be a safe integer"),
});

export type AddSeatsInput = z.infer<typeof addSeatsSchema>;

export function validateAddSeatsInput(payload: unknown): AddSeatsInput {
  return addSeatsSchema.parse(payload);
}

export function validateCreateEventInput(payload: unknown): CreateEventInput {
  return createEventSchema.parse(payload);
}

export function validateUpdateEventInput(payload: unknown): UpdateEventInput {
  return updateEventSchema.parse(payload);
}

export function validateSearchEventsQuery(payload: unknown): SearchEventsInput {
  return searchEventsQuerySchema.parse(payload);
}
