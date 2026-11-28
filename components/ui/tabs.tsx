"use client";

import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "./utils";

function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  );
}

function TabsList({
  className,
  variant = "line",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & {
  variant?: "line" | "pill";
}) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(
        variant === "line"
          ? "inline-flex items-center justify-start gap-6 sm:gap-8 border-b border-border/80 w-full h-auto p-0 bg-transparent rounded-none shadow-none overflow-x-auto overflow-y-hidden scrollbar-none"
          : "inline-flex h-[38px] items-center justify-center rounded-lg bg-muted/60 p-1 text-muted-foreground gap-1 border border-border/50",
        className
      )}
      {...props}
    />
  );
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-all duration-150 ease-out outline-none select-none cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:focus-visible:ring-ring/80 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        // Line styling (default)
        "group-data-[variant=line]/tabs-list:rounded-none group-data-[variant=line]/tabs-list:border-0 group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:px-1 group-data-[variant=line]/tabs-list:pb-3 group-data-[variant=line]/tabs-list:pt-2 group-data-[variant=line]/tabs-list:text-muted-foreground hover:text-foreground",
        "data-[state=active]:text-foreground data-[state=active]:font-semibold",
        "after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100",
        // Pill styling
        "[div[data-variant=pill]_&]:rounded-md [div[data-variant=pill]_&]:px-3 [div[data-variant=pill]_&]:py-1 [div[data-variant=pill]_&]:text-xs [div[data-variant=pill]_&]:after:hidden",
        "[div[data-variant=pill]_&]:data-[state=active]:bg-card [div[data-variant=pill]_&]:data-[state=active]:shadow-xl [div[data-variant=pill]_&]:data-[state=active]:border  [div[data-variant=pill]_&]:data-[state=active]:text-foreground [div[data-variant=pill]_&]:data-[state=active]:shadow-2xs dark:[div[data-variant=pill]_&]:data-[state=active]:bg-primary/15 dark:[div[data-variant=pill]_&]:data-[state=active]:border-transparent dark:[div[data-variant=pill]_&]:data-[state=active]:text-primary",
        className
      )}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 outline-none", className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
