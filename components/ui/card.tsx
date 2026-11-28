import * as React from "react";
import { cn } from "./utils";

/* ─── Padding scale ───────────────────────────────────────────────── */
const paddingMap = {
  none: "p-0",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
  default: "p-5 sm:p-6",
} as const;

const surfaceMap = {
  default:
    "bg-card text-card-foreground border border-border/20 shadow-lg hover:shadow-sm dark:border-transparent dark:shadow-none",
  solid:
    "bg-card text-card-foreground border border-border/20 shadow-lg hover:shadow-sm dark:border-transparent dark:shadow-none",
  glass:
    "bg-card/75 backdrop-blur-md text-card-foreground border border-border/20 shadow-xs hover:shadow-sm dark:bg-card dark:backdrop-blur-none dark:border-transparent",
  bordered:
    "bg-transparent text-card-foreground border border-border/90 shadow-none hover:border-border dark:bg-card/60 dark:border-border/70",
} as const;

/* ─── Card ────────────────────────────────────────────────────────── */

interface CardProps extends React.ComponentProps<"div"> {
  padding?: "none" | "sm" | "md" | "lg" | "default";
  surface?: "default" | "solid" | "glass" | "bordered";
}

function Card({
  className,
  padding = "default",
  surface = "default",
  ...props
}: CardProps) {
  return (
    <div
      data-slot="card"
      className={cn(
        "flex flex-col gap-4 rounded-2xl transition-all duration-200 ease-out",
        surfaceMap[surface] || surfaceMap.default,
        paddingMap[padding],
        className,
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 has-data-[slot=card-action]:grid-cols-[1fr_auto]",
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <h4
      data-slot="card-title"
      className={cn("leading-snug font-semibold text-base text-foreground tracking-tight", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <p
      data-slot="card-description"
      className={cn("text-muted-foreground text-xs sm:text-sm leading-relaxed", className)}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className,
      )}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("", className)}
      {...props}
    />
  );
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex items-center pt-4", className)}
      {...props}
    />
  );
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
};
export type { CardProps };
