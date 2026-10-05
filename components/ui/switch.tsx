"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "./utils";

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <div className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center">
      <SwitchPrimitive.Root
        data-slot="switch"
        className={cn(
          "peer relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors outline-none",
          "data-[state=checked]:bg-primary data-[state=unchecked]:bg-border",
          "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-40",
          className,
        )}
        {...props}
      >
        <SwitchPrimitive.Thumb
          data-slot="switch-thumb"
          className={cn(
            "pointer-events-none block size-6 rounded-full bg-white shadow-[0_2px_4px_rgba(38,44,80,0.2)] transition-transform",
            "data-[state=checked]:translate-x-[22px] data-[state=unchecked]:translate-x-[2px]"
          )}
        />
      </SwitchPrimitive.Root>
    </div>
  );
}

export { Switch };
