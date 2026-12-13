import type { EventCategory } from "@/types/api";

export const EVENT_CATEGORY_OPTIONS: Array<{ value: EventCategory; label: string }> = [
  { value: "CONCERT", label: "Concert" },
  { value: "CONFERENCE", label: "Conference" },
  { value: "SPORTS", label: "Sports" },
  { value: "THEATRE", label: "Theatre" },
  { value: "WORKSHOP", label: "Workshop" },
  { value: "OTHER", label: "Other" },
];
