import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

import { cn } from "./utils";

// LINT-STYLE RULE: Primary action buttons MUST render a text label.
// Icon-only buttons are allowed ONLY as secondary/tertiary variants (e.g. overflow menus).
// Every icon-only button must carry aria-label and a visible tooltip.

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-semibold transition-all duration-200 ease-out disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-5 shrink-0 outline-none focus:outline-none focus-visible:outline-none relative pointer-coarse:after:content-[''] pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:-translate-x-1/2 pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:min-w-[44px] pointer-coarse:after:min-h-[44px]",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-white border border-transparent shadow-2xs hover:shadow-xs hover:brightness-105 active:shadow-none active:scale-[0.99] transition-all",
        default:
          "bg-primary text-white border border-transparent shadow-2xs hover:shadow-xs hover:brightness-105 active:shadow-none active:scale-[0.99] transition-all",
        secondary:
          "bg-surface border border-border/80 text-foreground shadow-2xs hover:bg-surface-2 hover:border-border hover:shadow-xs active:shadow-none active:scale-[0.99] transition-all",
        outline:
          "bg-card border border-border/80 text-foreground shadow-2xs hover:bg-muted/40 hover:border-foreground/20 hover:shadow-xs active:shadow-none active:scale-[0.99] transition-all",
        ghost:
          "hover:bg-muted/50 hover:text-foreground text-foreground/80 shadow-none active:scale-[0.99] transition-all",
        destructive:
          "bg-destructive text-white border border-transparent shadow-2xs hover:shadow-xs hover:brightness-105 active:shadow-none active:scale-[0.99] transition-all",
        link: "text-primary underline-offset-4 hover:underline shadow-none bg-transparent px-2",
      },
      size: {
        md: "h-[var(--button-height-md,48px)] px-4 text-[14px]",
        lg: "h-[var(--button-height-lg,56px)] px-6 text-[16px]",
        default: "h-[var(--button-height-md,36px)] px-4 text-[14px]",
        sm: "h-[var(--button-height-md,36px)] px-4 text-[12px]",
        icon: "h-[var(--button-height-md,36px)] w-[var(--button-height-md,36px)] p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

interface ButtonProps
  extends React.ComponentProps<"button">,
  VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  iconOnly?: boolean;
  "aria-label"?: string;
  tooltip?: string;
  tooltipText?: string;
}

function Button({
  className,
  variant = "primary",
  size = "md",
  asChild = false,
  iconOnly = false,
  tooltip,
  tooltipText,
  "aria-label": ariaLabel,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  const isIconOnly = Boolean(iconOnly || size === "icon");
  const effectiveSize = isIconOnly ? "icon" : size;
  const effectiveTooltip = tooltip || tooltipText || (isIconOnly ? ariaLabel : undefined);

  if (isIconOnly && (variant === "primary" || variant === "default")) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "LINT RULE VIOLATION: Primary action buttons MUST render a text label. Icon-only buttons are ONLY allowed as secondary/tertiary variants."
      );
    }
  }

  const buttonElement = (
    <Comp
      data-slot="button"
      aria-label={ariaLabel || effectiveTooltip}
      className={cn(buttonVariants({ variant, size: effectiveSize, className }))}
      {...props}
    >
      {children}
    </Comp>
  );

  if (isIconOnly && effectiveTooltip) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{buttonElement}</TooltipTrigger>
          <TooltipContent>{effectiveTooltip}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return buttonElement;
}

export { Button, buttonVariants };
export type { ButtonProps };
