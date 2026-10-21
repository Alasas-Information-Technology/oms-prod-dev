import * as React from "react";

import { cn } from "./utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-[110px] w-full rounded-md bg-surface-2 dark:bg-card/40 px-4 py-3 text-base text-foreground transition-all duration-150 ease-out outline-none",
        "border border-border/80 shadow-2xs placeholder:text-muted-foreground/70",
        "hover:border-border hover:bg-surface-2/80",
        "focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:border-primary focus-visible:bg-surface dark:focus-visible:bg-card",
        "aria-invalid:border-destructive aria-invalid:text-destructive aria-invalid:focus-visible:ring-destructive/20",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted/40",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
