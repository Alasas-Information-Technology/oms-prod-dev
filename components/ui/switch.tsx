"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "./utils";

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ease-out outline-none select-none",
        "border border-border/60 shadow-2xs",
        "data-[state=checked]:bg-primary data-[state=checked]:border-primary/40",
        "data-[state=unchecked]:bg-muted/80 dark:data-[state=unchecked]:bg-muted dark:data-[state=unchecked]:border-[color:var(--field-border)]",
        "focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:focus-visible:ring-ring/80",
        "disabled:cursor-not-allowed disabled:opacity-40",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block size-3.5 rounded-full bg-white dark:bg-muted-foreground dark:data-[state=checked]:bg-primary-foreground shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
          "data-[state=checked]:translate-x-[17px] data-[state=unchecked]:translate-x-[2px]"
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
