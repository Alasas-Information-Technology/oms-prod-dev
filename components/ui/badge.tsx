import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";

import { cn } from "./utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-medium leading-normal w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1.5 [&>svg]:pointer-events-none outline-none [a&]:focus-visible:ring-2 [a&]:focus-visible:ring-primary/40 [a&]:focus-visible:ring-offset-1 transition-all duration-150 ease-out select-none",
  {
    variants: {
      tone: {
        neutral:
          "border-border/70 bg-muted/70 text-muted-foreground [a&]:hover:bg-muted dark:border-border dark:bg-muted/40",
        accent:
          "border-primary/25 bg-primary/10 text-secondary [a&]:hover:bg-primary/20 dark:bg-primary/20 dark:text-primary dark:border-transparent",
        success:
          "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 dark:bg-emerald-500/15 dark:border-transparent [a&]:hover:bg-emerald-500/20",
        warning:
          "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 dark:bg-amber-500/15 dark:border-transparent [a&]:hover:bg-amber-500/20",
        danger:
          "border-destructive/30 bg-destructive/10 text-destructive dark:text-red-300 dark:bg-destructive/15 dark:border-transparent [a&]:hover:bg-destructive/20",
        bronze:
          "border-amber-700/25 bg-amber-700/10 text-amber-800 dark:text-amber-200 dark:bg-amber-700/20 dark:border-transparent [a&]:hover:bg-amber-700/20",
        info:
          "border-secondary/30 bg-secondary/10 text-secondary dark:text-secondary-light dark:bg-secondary/15 dark:border-transparent [a&]:hover:bg-secondary/20",
      },
      variant: {
        default:
          "border-primary/25 bg-primary/10 text-secondary [a&]:hover:bg-primary/20 dark:bg-primary/20 dark:text-primary dark:border-transparent",
        secondary:
          "border-secondary/30 bg-secondary text-secondary-foreground shadow-2xs [a&]:hover:bg-secondary/90",
        destructive:
          "border-destructive/30 bg-destructive text-destructive-foreground shadow-2xs [a&]:hover:bg-destructive/90",
        outline:
          "border-border/90 text-foreground bg-transparent [a&]:hover:bg-muted/60 dark:border-border",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  },
);

interface BadgeProps
  extends React.ComponentProps<"span">,
    VariantProps<typeof badgeVariants> {
  asChild?: boolean;
  /** Show a dismiss/remove button */
  removable?: boolean;
  /** Callback when the remove button is clicked */
  onRemove?: () => void;
}

function Badge({
  className,
  tone,
  variant,
  asChild = false,
  removable = false,
  onRemove,
  children,
  ...props
}: BadgeProps) {
  const Comp = asChild ? Slot : "span";

  return (
    <Comp
      data-slot="badge"
      className={cn(
        badgeVariants({ tone: variant ? undefined : tone, variant }),
        className,
      )}
      {...props}
    >
      {children}
      {removable && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove?.();
          }}
          className="ml-0.5 -mr-1 size-4 rounded-sm inline-flex items-center justify-center opacity-60 hover:opacity-100 transition-opacity"
          aria-label="Remove"
        >
          <X className="size-2.5" />
        </button>
      )}
    </Comp>
  );
}

export { Badge, badgeVariants };
export type { BadgeProps };
