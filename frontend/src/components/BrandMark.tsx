import { cn } from "cn";

interface BrandMarkProps {
  size?: "sm" | "md";
  wordmarkClassName?: string;
}

export function BrandMark({ size = "sm", wordmarkClassName }: BrandMarkProps) {
  const boxClass = size === "md" ? "h-6 w-6 p-1" : "h-5 w-5 p-1";
  const cellClass = size === "md" ? "h-1.5 w-1.5" : "h-1 w-1";

  return (
    <span className="inline-flex items-center gap-2 shrink-0">
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-sm bg-primary",
          boxClass,
        )}
        aria-hidden="true"
      >
        <span className="grid grid-cols-2 gap-0.5">
          <span className={cn("bg-primary-foreground", cellClass)} />
          <span className={cn("bg-primary-foreground/50", cellClass)} />
          <span className={cn("bg-primary-foreground/50", cellClass)} />
          <span className={cn("bg-primary-foreground", cellClass)} />
        </span>
      </span>
      <span
        className={cn(
          "font-semibold tracking-[-0.015em] text-on-surface",
          size === "md" ? "text-[20px] leading-[26px] tracking-[-0.02em]" : "text-[16px] leading-[22px]",
          wordmarkClassName,
        )}
      >
        Seatgrid
      </span>
    </span>
  );
}
