import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

import { cn } from "./utils";

// LINT-STYLE RULE: Primary action buttons MUST render a text label.
// Icon-only buttons are ONLY allowed as secondary/tertiary variants (e.g. overflow menus).

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[6px] font-semibold transition-all duration-200 ease-out disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-5 shrink-0 outline-none focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent focus-visible:ring-offset-2 active:shadow-[inset_0_2px_4px_rgba(38,44,80,0.18)]",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-white border-transparent shadow-[0_2px_4px_rgba(38,44,80,0.12),_0_1px_2px_rgba(38,44,80,0.08),_inset_0_1px_0_rgba(255,255,255,0.4)] hover:bg-primary/90",
        default:
          "bg-primary text-white border-transparent shadow-[0_2px_4px_rgba(38,44,80,0.12),_0_1px_2px_rgba(38,44,80,0.08),_inset_0_1px_0_rgba(255,255,255,0.4)] hover:bg-primary/90",
        secondary:
          "bg-surface border-[1.5px] border-primary text-primary shadow-[0_2px_4px_rgba(38,44,80,0.12),_0_1px_2px_rgba(38,44,80,0.08),_inset_0_1px_0_rgba(255,255,255,0.4)] hover:bg-surface-2",
        outline:
          "bg-surface border-[1.5px] border-primary text-primary shadow-[0_2px_4px_rgba(38,44,80,0.12),_0_1px_2px_rgba(38,44,80,0.08),_inset_0_1px_0_rgba(255,255,255,0.4)] hover:bg-surface-2",
        ghost:
          "hover:bg-accent/10 hover:text-primary shadow-none",
        destructive:
          "bg-destructive text-white border-transparent shadow-[0_2px_4px_rgba(38,44,80,0.12),_0_1px_2px_rgba(38,44,80,0.08),_inset_0_1px_0_rgba(255,255,255,0.4)] hover:bg-destructive/90",
        link: "text-primary underline-offset-4 hover:underline shadow-none bg-transparent px-2",
      },
      size: {
        default: "h-9 px-4 text-[15px] min-w-[36px]",
        sm: "h-8 px-3 text-[13px] min-w-[32px]",
        lg: "h-12 px-6 text-[18px] min-w-[48px]",
        icon: "px-0 size-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

interface ButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  iconOnly?: boolean;
  "aria-label"?: string;
  tooltipText?: string;
}

function Button({
  className,
  variant,
  size,
  asChild = false,
  iconOnly = false,
  tooltipText,
  "aria-label": ariaLabel,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  const effectiveSize = iconOnly ? "icon" : size;

  if (iconOnly && (variant === "primary" || variant === "default")) {
    console.warn("LINT RULE VIOLATION: Primary action buttons MUST render a text label. Icon-only buttons are only allowed as secondary/tertiary variants.");
  }
  if (iconOnly && !ariaLabel) {
    console.warn("LINT RULE VIOLATION: Icon-only buttons must have an aria-label.");
  }

  const buttonElement = (
    <Comp
      data-slot="button"
      aria-label={ariaLabel}
      className={cn(buttonVariants({ variant, size: effectiveSize, className }))}
      {...props}
    />
  );

  if (iconOnly && tooltipText) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{buttonElement}</TooltipTrigger>
          <TooltipContent>{tooltipText}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return buttonElement;
}

export { Button, buttonVariants };
export type { ButtonProps };
