import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

import { cn } from "./utils";

// LINT-STYLE RULE: Primary action buttons MUST render a text label.
// Icon-only buttons are allowed ONLY as secondary/tertiary variants (e.g. overflow menus).
// Every icon-only button must carry aria-label and a visible tooltip.

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-semibold transition-all duration-200 ease-out disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-5 shrink-0 outline-none focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent focus-visible:ring-offset-2 relative pointer-coarse:after:content-[''] pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:-translate-x-1/2 pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:min-w-[44px] pointer-coarse:after:min-h-[44px]",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-white border-transparent shadow-[0_2px_4px_rgba(38,44,80,0.12),_0_1px_2px_rgba(38,44,80,0.08),_inset_0_1px_0_rgba(255,255,255,0.4)] hover:brightness-105 active:shadow-[inset_0_2px_4px_rgba(38,44,80,0.18)] active:translate-y-[0.5px]",
        default:
          "bg-primary text-white border-transparent shadow-[0_2px_4px_rgba(38,44,80,0.12),_0_1px_2px_rgba(38,44,80,0.08),_inset_0_1px_0_rgba(255,255,255,0.4)] hover:brightness-105 active:shadow-[inset_0_2px_4px_rgba(38,44,80,0.18)] active:translate-y-[0.5px]",
        secondary:
          "bg-surface border-[1.5px] border-primary text-primary shadow-[0_2px_4px_rgba(38,44,80,0.12),_0_1px_2px_rgba(38,44,80,0.08),_inset_0_1px_0_rgba(255,255,255,0.4)] hover:bg-surface-2 active:shadow-[inset_0_2px_4px_rgba(38,44,80,0.18)] active:translate-y-[0.5px]",
        outline:
          "bg-surface border-[1.5px] border-primary text-primary shadow-[0_2px_4px_rgba(38,44,80,0.12),_0_1px_2px_rgba(38,44,80,0.08),_inset_0_1px_0_rgba(255,255,255,0.4)] hover:bg-surface-2 active:shadow-[inset_0_2px_4px_rgba(38,44,80,0.18)] active:translate-y-[0.5px]",
        ghost:
          "hover:bg-accent/10 hover:text-primary shadow-none active:shadow-[inset_0_2px_4px_rgba(38,44,80,0.18)]",
        destructive:
          "bg-destructive text-white border-transparent shadow-[0_2px_4px_rgba(38,44,80,0.12),_0_1px_2px_rgba(38,44,80,0.08),_inset_0_1px_0_rgba(255,255,255,0.4)] hover:brightness-105 active:shadow-[inset_0_2px_4px_rgba(38,44,80,0.18)] active:translate-y-[0.5px]",
        link: "text-primary underline-offset-4 hover:underline shadow-none bg-transparent px-2",
      },
      size: {
        md: "h-[var(--button-height-md,36px)] px-4 text-[16px]",
        lg: "h-[var(--button-height-lg,48px)] px-6 text-[18px]",
        default: "h-[var(--button-height-md,36px)] px-4 text-[16px]",
        sm: "h-[var(--button-height-md,36px)] px-4 text-[16px]",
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
