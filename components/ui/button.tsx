
"use client";

import * as React from "react";
import { Slot, Slottable } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group inline-flex items-center justify-center whitespace-nowrap font-medium select-none transition-all duration-150 ease-out outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 active:scale-[0.98] active:translate-y-[0.5px]",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/92 border border-primary/15 dark:border-white/10",
        primary:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/92 border border-primary/15 dark:border-white/10",
        destructive:
          "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90 border border-destructive/20",
        outline:
          "border border-border/80 bg-card dark:bg-background text-foreground shadow-2xs hover:bg-muted/60 hover:border-border hover:text-foreground dark:bg-card/40 dark:border-white/[0.08] dark:hover:bg-muted/40",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/85 border border-secondary/20",
        ghost:
          "text-foreground hover:bg-muted/70 hover:text-foreground dark:hover:bg-muted/50",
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
  icon?: React.ComponentType<any>;
  iconPlacement?: "left" | "right";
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
      icon: Icon,
      iconPlacement,
      asChild = false,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : "button";

    const renderIcon = (placement: "left" | "right") => {
      if (!Icon || iconPlacement !== placement) {
        return null;
      }

      if (effect !== "expandIcon") {
        return <Icon aria-hidden="true" />;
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
          <Icon />
        </span>
      );
    };

    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, effect, size }), className)}
        {...(!asChild ? { type } : {})}
        {...props}
      >
        {renderIcon("left")}
        <Slottable>{children}</Slottable>
        {renderIcon("right")}
      </Comp>
    );
  }
);

Button.displayName = "Button";

export { Button, buttonVariants };
