import * as React from "react";

import { cn } from "./utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "resize-none border border-border/80 placeholder:text-muted-foreground",
        "flex min-h-[120px] w-full rounded-md bg-surface-2 px-4 py-3 text-base transition-all outline-none",
        "shadow-2xs focus:shadow-xs focus:bg-surface",
        "focus:outline-none focus-visible:outline-none focus:border-primary/80",
        "aria-invalid:border-[1.5px] aria-invalid:border-destructive",
        "disabled:cursor-not-allowed disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
