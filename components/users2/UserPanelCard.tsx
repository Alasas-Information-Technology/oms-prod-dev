"use client";

import * as React from "react";

import {
  Card,
} from "@/components/ui/card";
import { cn } from "@/components/ui/utils";

export interface UserPanelCardProps
  extends React.HTMLAttributes<HTMLDivElement> {
  title: string;

  description?: string;

  headerAction?:
    React.ReactNode;
}

export function UserPanelCard({
  title,
  description,
  headerAction,
  className,
  children,
  ...props
}: UserPanelCardProps) {
  return (
    <Card
      surface="solid"
      className={cn(
        "overflow-hidden border-border/70 bg-card shadow-2xs",
        className,
      )}
      {...props}
    >
      <div className="flex min-h-[64px] items-center justify-between gap-4 border-b border-border/60 px-5 py-3.5">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold tracking-tight text-foreground">
            {
              title
            }
          </h3>

          {description && (
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {
                description
              }
            </p>
          )}
        </div>

        {headerAction && (
          <div className="shrink-0">
            {
              headerAction
            }
          </div>
        )}
      </div>

      <div className="flex flex-col">
        {
          children
        }
      </div>
    </Card>
  );
}

export interface UserPanelRowProps
  extends React.HTMLAttributes<HTMLDivElement> {
  children:
    React.ReactNode;
}

export function UserPanelRow({
  className,
  children,
  ...props
}: UserPanelRowProps) {
  return (
    <div
      className={cn(
        "flex min-h-[64px] items-center justify-between border-b border-border/50 px-5 py-3.5 text-sm last:border-b-0",
        className,
      )}
      {...props}
    >
      {
        children
      }
    </div>
  );
}