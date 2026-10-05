import * as React from "react";

import { cn } from "./utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "resize-none border-[1.5px] border-border/80 placeholder:text-muted-foreground",
        "flex min-h-[120px] w-full rounded-[6px] bg-surface-2 px-4 py-3 text-[18px] transition-all outline-none",
        "shadow-[inset_0_1px_3px_rgba(38,44,80,0.1)]",
        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent focus-visible:ring-offset-2",
        "aria-invalid:border-[1.5px] aria-invalid:border-destructive",
        "disabled:cursor-not-allowed disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
