"use client";

import { Slot, Slottable } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { useFestival } from "../festival/FestivalProvider";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { cn } from "./utils";
import { Sparkle } from "lucide-react";
import Image from "next/image";

const buttonVariants = cva(
  "group inline-flex items-center justify-center whitespace-nowrap font-medium select-none transition-all duration-150 ease-out outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:focus-visible:ring-ring/80 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 active:scale-[0.98] active:translate-y-[0.5px] cursor-pointer disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/92 border border-primary/15 dark:border-transparent",
        primary:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/92 border border-primary/15 dark:border-transparent",
        destructive:
          "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90 border border-destructive/20",
        outline:
          "border border-border/80 bg-card text-foreground shadow-2xs hover:bg-muted/60 hover:border-border hover:text-foreground dark:bg-surface-2 dark:border-[color:var(--field-border)] dark:hover:bg-muted/70 dark:hover:border-muted-foreground",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/85 border border-secondary/20",
        ghost:
          "text-foreground bg-muted/50 hover:bg-primary/20 hover:text-foreground dark:hover:bg-muted/50",
        link:
          "text-primary underline-offset-4 hover:underline active:scale-100 active:translate-y-0",
      },
      effect: {
        expandIcon: "gap-0 relative",
        ringHover:
          "transition-all duration-300 hover:ring-2 hover:ring-primary/40 hover:ring-offset-2",

        shine:
          "relative isolate overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.4)_50%,transparent_75%)] before:bg-[length:250%_250%] before:bg-no-repeat before:animate-shine",

        shineHover:
          "relative isolate overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.4)_50%,transparent_75%)] before:bg-[length:250%_250%] before:bg-[position:200%_0] before:bg-no-repeat before:transition-[background-position] before:duration-1000 hover:before:bg-[position:-100%_0]",

        gooeyRight:
          "relative isolate overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:translate-x-[150%] before:translate-y-[150%] before:scale-[2.5] before:rounded-[100%] before:bg-gradient-to-r before:from-white/30 before:transition-transform before:duration-1000 hover:before:translate-x-0 hover:before:translate-y-0",

        gooeyLeft:
          "relative isolate overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:-z-10 after:translate-x-[-150%] after:translate-y-[150%] after:scale-[2.5] after:rounded-[100%] after:bg-gradient-to-l after:from-white/30 after:transition-transform after:duration-1000 hover:after:translate-x-0 hover:after:translate-y-0",

        underline:
          "relative !no-underline after:absolute after:bottom-2 after:h-px after:w-2/3 after:origin-bottom-left after:scale-x-100 after:bg-primary after:transition-transform after:duration-300 after:ease-in-out hover:after:origin-bottom-right hover:after:scale-x-0",

        hoverUnderline:
          "relative !no-underline after:absolute after:bottom-2 after:h-px after:w-2/3 after:origin-bottom-right after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 after:ease-in-out hover:after:origin-bottom-left hover:after:scale-x-100",

        gradientSlideShow:
          "bg-[linear-gradient(-45deg,var(--gradient-lime),var(--gradient-ocean),var(--gradient-wine),var(--gradient-rust))] bg-[length:400%_400%] animate-gradient-flow",
      },

      size: {
        sm: "h-8 px-3 text-xs rounded-md gap-1.5 [&_svg]:size-3.5",
        default: "h-[38px] px-4 text-sm rounded-md gap-2 [&_svg]:size-4",
        md: "h-[38px] px-4 text-sm rounded-md gap-2 [&_svg]:size-4",
        lg: "h-11 px-5 text-base rounded-md gap-2.5 [&_svg]:size-5",
        xl: "h-12 min-h-[48px] px-5 text-base rounded-md gap-2.5 [&_svg]:size-5",
        icon: "size-[38px] p-0 rounded-md [&_svg]:size-4",
        "icon-sm": "size-8 p-0 rounded-md [&_svg]:size-3.5",
        "icon-lg": "size-11 p-0 rounded-md [&_svg]:size-5",
        "icon-xl": "size-12 p-0 rounded-md [&_svg]:size-5",
      },
    },

    defaultVariants: {
      variant: "default",
      size: "default",
      effect: null,
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }> | React.ReactNode;
  iconPlacement?: "left" | "right";
  iconOnly?: boolean;
  loading?: boolean;
  tooltip?: string;
  tooltipText?: string;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      effect,
      size,
      icon,
      iconPlacement = "left",
      iconOnly = false,
      asChild = false,
      loading = false,
      disabled,
      tooltip,
      tooltipText,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {

    const { mode, enabled, festival } = useFestival();
    console.log("🚀 ~ mode, enabled:", mode, enabled, festival?.code)

    const Comp = asChild ? Slot : "button";
    const isIconOnly = Boolean(
      iconOnly ||
      size === "icon" ||
      size === "icon-sm" ||
      size === "icon-lg" ||
      size === "icon-xl"
    );

    const renderIcon = (placement: "left" | "right") => {
      if (!icon || iconPlacement !== placement) {
        return null;
      }

      const iconElement = React.isValidElement(icon) ? (
        icon
      ) : typeof icon === "function" ||
        (typeof icon === "object" && icon !== null && "$$typeof" in (icon as unknown as Record<string, unknown>)) ? (
        React.createElement(icon as React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>, {
          "aria-hidden": "true",
          className: "size-4 shrink-0",
        })
      ) : (
        (icon as React.ReactNode)
      );

      if (effect !== "expandIcon") {
        return iconElement;
      }

      return (
        <span
          aria-hidden="true"
          className={
            placement === "left"
              ? "grid w-0 translate-x-0 place-items-center overflow-hidden pr-0 opacity-0 transition-all duration-200 group-hover:w-5 group-hover:translate-x-0 group-hover:pr-2 group-hover:opacity-100"
              : "grid w-0 translate-x-full place-items-center overflow-hidden pl-0 opacity-0 transition-all duration-200 group-hover:w-5 group-hover:translate-x-0 group-hover:pl-2 group-hover:opacity-100"
          }
        >
          {iconElement}
        </span>
      );
    };

    const renderChildren = () => {
      if (loading && isIconOnly) {
        return null;
      }
      return asChild ? <Slottable>{children}</Slottable> : children;
    };

    const buttonElement = (
      <Comp
        ref={ref}
        data-slot="button"
        aria-busy={loading ? true : undefined}
        disabled={disabled || loading}
        className={cn(
          buttonVariants({ variant, effect, size }),
          loading && "opacity-70 pointer-events-none cursor-not-allowed",
          className,
          'relative'
        )}
        {...(!asChild ? { type } : {})}
        {...props}
      >
        {loading && (
          <svg
            className="animate-spin size-4 shrink-0"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {!loading && renderIcon("left")}
        {renderChildren()}
        {!loading && renderIcon("right")}

        {/* Christmas Special */}
        {festival?.code === "CHRISTMAS" && (variant === 'primary' || variant === 'default' || !variant)
          && (
            <>
              <Image height={3} width={30} src="/images/illustrations/christmas/snow-4.png" alt="Christmas Snow" className="ml-1 absolute top-[-5px] right-0 h-3! w-30! " />
              <Image height={3} width={25} src="/images/illustrations/christmas/snow-1.png" alt="Christmas Snow" className="ml-1 absolute top-[-7px] left-0 h-3! w-30! " />
            </>
          )
        }
        {/* New Year Special */}
        {festival?.code === "NEW_YEAR" && (variant === 'primary' || variant === 'default' || !variant)
          && (
            <img
              src="/images/illustrations/new-year/button-star.svg"
              alt=""
              aria-hidden="true"
              data-festival-decoration="new-year-button-star"
              className="pointer-events-none absolute -top-1 -right-1 size-3 print:hidden"
            />
          )
        }



      </Comp>
    );

    const effectiveTooltip =
      tooltip ||
      tooltipText ||
      (isIconOnly && typeof props["aria-label"] === "string" ? props["aria-label"] : undefined);

    if (effectiveTooltip) {
      return (
        <Tooltip>
          <TooltipTrigger asChild>{buttonElement}</TooltipTrigger>
          <TooltipContent>{effectiveTooltip}</TooltipContent>
        </Tooltip>
      );
    }

    return buttonElement;
  }
);

Button.displayName = "Button";

export { Button, buttonVariants };
export default Button;
