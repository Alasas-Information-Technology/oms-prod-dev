import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "./utils";

const alertVariants = cva(
  "relative w-full rounded-xl border p-4 text-sm grid has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] grid-cols-[0_1fr] has-[>svg]:gap-x-3 gap-y-1 items-start [&>svg]:size-4 [&>svg]:translate-y-0.5 transition-all duration-150 ease-out",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground border-border/80 shadow-2xs",
        info: "bg-secondary/10 border-secondary/30 text-foreground [&>svg]:text-secondary dark:[&>svg]:text-info dark:bg-info/10 dark:border-transparent",
        success: "bg-emerald-500/10 border-emerald-500/30 text-foreground [&>svg]:text-emerald-600 dark:[&>svg]:text-success dark:border-transparent",
        warning: "bg-amber-500/10 border-amber-500/30 text-foreground [&>svg]:text-amber-600 dark:[&>svg]:text-warning dark:border-transparent",
        destructive:
          "bg-destructive/10 border-destructive/30 text-destructive dark:text-destructive dark:border-transparent [&>svg]:text-destructive *:data-[slot=alert-description]:text-destructive/90",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Alert({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "col-start-2 line-clamp-1 min-h-4 font-semibold tracking-tight text-sm text-foreground leading-snug",
        className,
      )}
      {...props}
    />
  );
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "text-muted-foreground col-start-2 grid justify-items-start gap-1 text-xs sm:text-sm [&_p]:leading-relaxed mt-0.5",
        className,
      )}
      {...props}
    />
  );
}

export { Alert, AlertTitle, AlertDescription };
