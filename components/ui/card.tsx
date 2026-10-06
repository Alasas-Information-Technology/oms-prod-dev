import * as React from "react";
import { cn } from "./utils";

/* ─── Padding scale ───────────────────────────────────────────────── */
const paddingMap = {
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
  default: "p-6", // 24px padding default
} as const;

/* ─── Card ────────────────────────────────────────────────────────── */

interface CardProps extends React.ComponentProps<"div"> {
  padding?: "sm" | "md" | "lg" | "default";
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
        "flex flex-col gap-4 rounded-lg bg-surface text-card-foreground transition-all duration-200 ease-out",
        "shadow-[0_2px_6px_rgba(38,44,80,0.08),_0_1px_2px_rgba(38,44,80,0.06),_inset_0_1px_0_rgba(255,255,255,0.8)]",
        "dark:shadow-[0_2px_8px_rgba(0,0,0,0.3),_0_1px_2px_rgba(0,0,0,0.2),_inset_0_1px_0_rgba(255,255,255,0.04)]",
        "border-none", // Border is handled by inset shadow per spec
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
        "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 has-data-[slot=card-action]:grid-cols-[1fr_auto]",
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
      className={cn("leading-tight font-semibold text-2xl text-heading", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <p
      data-slot="card-description"
      className={cn("text-muted-foreground text-lg", className)}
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
