import type { EventCategory } from "@/types/api";

export interface EventFilterDraft {
  name: string;
  venue: string;
  category: EventCategory | "ALL";
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
}

export const EMPTY_FILTER_DRAFT: EventFilterDraft = {
  name: "",
  venue: "",
  category: "ALL",
  from: "",
  to: "",
  minPrice: "",
  maxPrice: "",
};
