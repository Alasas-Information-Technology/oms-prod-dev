
"use client";

import * as React from "react";
import { Slot, Slottable } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        primary: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      effect: {
        expandIcon: "gap-0 relative",
        ringHover:
          "transition-all duration-300 hover:ring-2 hover:ring-primary/90 hover:ring-offset-2",

        shine:
          "relative isolate overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.5)_50%,transparent_75%)] before:bg-[length:250%_250%] before:bg-no-repeat before:animate-shine",

        shineHover:
          "relative isolate overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.5)_50%,transparent_75%)] before:bg-[length:250%_250%] before:bg-[position:200%_0] before:bg-no-repeat before:transition-[background-position] before:duration-1000 hover:before:bg-[position:-100%_0]",

        gooeyRight:
          "relative isolate overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:translate-x-[150%] before:translate-y-[150%] before:scale-[2.5] before:rounded-[100%] before:bg-gradient-to-r before:from-white/40 before:transition-transform before:duration-1000 hover:before:translate-x-0 hover:before:translate-y-0",

        gooeyLeft:
          "relative isolate overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:-z-10 after:translate-x-[-150%] after:translate-y-[150%] after:scale-[2.5] after:rounded-[100%] after:bg-gradient-to-l after:from-white/40 after:transition-transform after:duration-1000 hover:after:translate-x-0 hover:after:translate-y-0",

        underline:
          "relative !no-underline after:absolute after:bottom-2 after:h-px after:w-2/3 after:origin-bottom-left after:scale-x-100 after:bg-primary after:transition-transform after:duration-300 after:ease-in-out hover:after:origin-bottom-right hover:after:scale-x-0",

        hoverUnderline:
          "relative !no-underline after:absolute after:bottom-2 after:h-px after:w-2/3 after:origin-bottom-right after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 after:ease-in-out hover:after:origin-bottom-left hover:after:scale-x-100",

        gradientSlideShow:
          "bg-[linear-gradient(-45deg,var(--gradient-lime),var(--gradient-ocean),var(--gradient-wine),var(--gradient-rust))] bg-[length:400%_400%] animate-gradient-flow",
      },

      size: {
        md: "h-[var(--button-height-md,48px)] px-4 text-[14px]",
        lg: "h-[var(--button-height-lg,56px)] px-6 text-[16px]",
        default: "h-[var(--button-height-md,36px)] px-4 text-[14px]",
        sm: "h-[var(--button-height-sm,36px)] px-4 text-[12px]",
        icon: "size-[var(--button-height-icon,36px)] p-0",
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
