import { z } from "zod";

const safePositiveInteger = (field: string) =>
  z
    .number()
    .int(`${field} must be an integer`)
    .positive(`${field} must be at least 1`)
    .refine(Number.isSafeInteger, `${field} must be a safe integer`);

export const bookTicketsSchema = z.object({
  tickets: safePositiveInteger("tickets"),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;

export function validateBookTicketsInput(payload: unknown): BookTicketsInput {
  return bookTicketsSchema.parse(payload);
}
