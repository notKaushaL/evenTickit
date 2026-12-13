const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function formatPrice(value: number): string {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatEventDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date to be announced" : dateTimeFormatter.format(date);
}

export function hasEventStarted(value: string, now: number = Date.now()): boolean {
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? true : timestamp <= now;
}
