import { DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

export function DialogCloseButton({ label }: { label: string }) {
  return (
    <DialogClose asChild>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={label}
        className="absolute right-4 top-4 size-8 border-outline bg-surface-card"
      >
        <X className="size-4" aria-hidden="true" />
      </Button>
    </DialogClose>
  );
}
