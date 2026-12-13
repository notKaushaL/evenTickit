import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export function InlineErrorAlert({ message }: { message: string | null }) {
  if (!message) {
    return null;
  }

  return (
    <div
      role="alert"
      className="rounded-md border border-error-border bg-error px-3 py-2 flex items-start gap-2 text-[13px] leading-[18px] text-on-error"
    >
      <AlertCircle className="size-4 shrink-0 mt-0.5 text-on-error" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen w-full bg-surface bg-dot-pattern flex flex-col items-center justify-center px-4 sm:px-6 py-8">
      <div className="flex flex-col items-center gap-3 mb-8 text-center">
        <BrandMark size="md" />
        <p className="font-mono text-[11px] leading-[14px] tracking-[0.04em] text-muted-text uppercase">
          Event Ticket Booking System
        </p>
      </div>
      {children}
    </main>
  );
}
