"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { Card } from "@/components/ui/card";

export interface UserPanelCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  headerAction?: React.ReactNode;
}

export function UserPanelCard({
  title,
  description,
  icon,
  headerAction,
  className,
  children,
  ...props
}: UserPanelCardProps) {
  return (
    <Card
      surface="solid"
      className={cn("flex flex-col overflow-hidden rounded-xl border-border/70 shadow-xs", className)}
      {...props}
    >
      <div className="flex min-h-14 items-center justify-between gap-3 px-5 py-3 border-b border-border/60 bg-muted/20 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {icon && (
            <div className="shrink-0">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold font-display text-foreground tracking-tight truncate">
              {title}
            </h3>
            {description && (
              <p className="text-xs text-muted-foreground truncate">
                {description}
              </p>
            )}
          </div>
        </div>
        {headerAction && (
          <div className="flex items-center text-sm shrink-0">
            {headerAction}
          </div>
        )}
      </div>
      <div className="flex flex-col [&>div:not(:last-child)]:border-b [&>div:not(:last-child)]:border-border/50">
        {children}
      </div>
    </Card>
  );
}

export interface UserPanelRowProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function UserPanelRow({ className, children, ...props }: UserPanelRowProps) {
  return (
    <div
      className={cn(
        "min-h-12 py-3 px-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-4 gap-y-1 text-sm transition-colors hover:bg-muted/20 min-w-0",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
