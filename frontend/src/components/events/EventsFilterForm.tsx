import type { FormEvent } from "react";
import { RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { EventFilterDraft } from "@/lib/eventFilters";
import type { EventCategory } from "@/types/api";

const CATEGORY_OPTIONS: Array<{ value: EventCategory | "ALL"; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "CONCERT", label: "Concert" },
  { value: "CONFERENCE", label: "Conference" },
  { value: "SPORTS", label: "Sports" },
  { value: "THEATRE", label: "Theatre" },
  { value: "WORKSHOP", label: "Workshop" },
  { value: "OTHER", label: "Other" },
];

interface EventsFilterFormProps {
  draft: EventFilterDraft;
  onChange: (draft: EventFilterDraft) => void;
  onSubmit: () => void;
  onReset: () => void;
}

const fieldLabelClassName = "text-[12px] leading-[16px] font-medium text-on-surface";

export function EventsFilterForm({ draft, onChange, onSubmit, onReset }: EventsFilterFormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-outline bg-surface-card p-4"
      aria-label="Event filters"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
        <div className="flex flex-col gap-1.5 xl:col-span-4">
          <Label htmlFor="filter-name" className={fieldLabelClassName}>
            Event Name
          </Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-text"
              aria-hidden="true"
            />
            <Input
              id="filter-name"
              placeholder="Search events"
              value={draft.name}
              onChange={(event) => onChange({ ...draft, name: event.target.value })}
              className="h-9 pl-9 text-[14px]"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5 xl:col-span-3">
          <Label htmlFor="filter-venue" className={fieldLabelClassName}>
            Venue
          </Label>
          <Input
            id="filter-venue"
            placeholder="Search venues"
            value={draft.venue}
            onChange={(event) => onChange({ ...draft, venue: event.target.value })}
            className="h-9 text-[14px]"
          />
        </div>

        <div className="flex flex-col gap-1.5 xl:col-span-2">
          <Label htmlFor="filter-category" className={fieldLabelClassName}>
            Category
          </Label>
          <Select
            value={draft.category}
            onValueChange={(value) =>
              onChange({ ...draft, category: value as EventFilterDraft["category"] })
            }
          >
            <SelectTrigger id="filter-category" className="h-9 w-full text-[14px]">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5 xl:col-span-3">
          <span className={fieldLabelClassName}>Date Range</span>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <Label htmlFor="filter-from" className="sr-only">
                From date
              </Label>
              <Input
                id="filter-from"
                type="date"
                value={draft.from}
                onChange={(event) => onChange({ ...draft, from: event.target.value })}
                className="h-9 px-2 font-mono text-[12px] tabular-nums"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="filter-to" className="sr-only">
                To date
              </Label>
              <Input
                id="filter-to"
                type="date"
                value={draft.to}
                onChange={(event) => onChange({ ...draft, to: event.target.value })}
                className="h-9 px-2 font-mono text-[12px] tabular-nums"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-3 border-t border-outline pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] leading-[14px] uppercase tracking-[0.04em] text-muted-text">
            Price Range
          </span>
          <Input
            aria-label="Minimum price"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            placeholder="Min $"
            value={draft.minPrice}
            onChange={(event) => onChange({ ...draft, minPrice: event.target.value })}
            className="h-8 w-24 px-2 font-mono text-[12px] tabular-nums"
          />
          <span className="text-muted-text" aria-hidden="true">
            –
          </span>
          <Input
            aria-label="Maximum price"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            placeholder="Max $"
            value={draft.maxPrice}
            onChange={(event) => onChange({ ...draft, maxPrice: event.target.value })}
            className="h-8 w-24 px-2 font-mono text-[12px] tabular-nums"
          />
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onReset}
            className="h-8 px-3 text-[12px] leading-[16px] font-medium text-on-surface-variant hover:text-on-surface"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reset
          </Button>
          <Button type="submit" size="sm" className="h-8 px-3 text-[12px] leading-[16px]">
            <Search className="size-3.5" aria-hidden="true" />
            Search
          </Button>
        </div>
      </div>
    </form>
  );
}
