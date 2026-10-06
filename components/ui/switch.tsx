"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "./utils";

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <div className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center p-1">
      <SwitchPrimitive.Root
        data-slot="switch"
        className={cn(
          "peer relative inline-flex h-7 w-12 shrink-0 items-center rounded-md transition-all outline-none",
          "border-[1.5px] border-border/80",
          "data-[state=checked]:bg-primary data-[state=unchecked]:bg-surface-2",
          "focus:outline-none focus-visible:outline-none",
          "disabled:cursor-not-allowed disabled:opacity-40",
          className,
        )}
        {...props}
      >
        <SwitchPrimitive.Thumb
          data-slot="switch-thumb"
          className={cn(
            "pointer-events-none block size-5 rounded-sm bg-white transition-transform",
            "shadow-[0_1px_3px_rgba(38,44,80,0.25),_0_1px_1px_rgba(38,44,80,0.15)]",
            "data-[state=checked]:translate-x-[24px] data-[state=unchecked]:translate-x-[2px]"
          )}
        />
      </SwitchPrimitive.Root>
    </div>
  );
}

export { Switch };
