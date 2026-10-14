"use client";

import * as React from "react";
import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { MagicCard } from "@/components/ui/magic-card";

import { cn } from "@/lib/utils";
import { getComplementaryColor } from "@/lib/utils/colors";

export interface UserKpiCardProps {
  title: string;

  count: React.ReactNode;

  caption?: React.ReactNode;

  Icon: LucideIcon;

  color: string;

  iconColor: string;

  iconBg: string;

  isActive?: boolean;

  onClick?: () => void;

  className?: string;
}

/**
 * Users 2 KPI card.
 *
 * This is intentionally isolated from RequestsKpiCards.tsx.
 *
 * It copies the same Card + MagicCard visual language,
 * but is owned by User Administration.
 */
export function UserKpiCard({
  title,
  count,
  caption,
  Icon,
  color,
  iconColor,
  iconBg,
  isActive = false,
  onClick,
  className,
}: UserKpiCardProps) {
  const complementary =
    getComplementaryColor(
      color,
    );

  const clickable =
    typeof onClick ===
    "function";

  return (
    <Card
      aria-pressed={
        clickable
          ? isActive
          : undefined
      }
      onClick={
        onClick
      }
      className={cn(
        "relative border-none! p-0",
        "transition-all duration-200",

        clickable &&
          [
            "cursor-pointer",
            "hover:-translate-y-0.5",
            "active:translate-y-0",
          ],

        className,
      )}
      style={{
        boxShadow: isActive
          ? `0 8px 24px ${color}28`
          : undefined,
      }}
    >
      <MagicCard
        gradientColor={`${color}35`}
        gradientFrom={`${complementary}90`}
        gradientTo={`${color}90`}
        className={cn(
          "bg-card! group relative",
          "flex min-h-[112px] w-full flex-row! justify-between",
          "rounded-xl p-4.5 text-left",
          "transition-all duration-200",

          clickable
            ? "cursor-pointer"
            : "cursor-default",
        )}
      >
        <div className="min-w-0 w-full pr-12">
          <span className="mb-4 block whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {title}
          </span>

          <h2 className="block leading-none tracking-tight text-foreground">
            <span className="text-4xl font-medium">
              {count}
            </span>
          </h2>

          {caption && (
            <div className="mt-2 truncate text-xs text-muted-foreground">
              {caption}
            </div>
          )}
        </div>
      </MagicCard>

      <span
        className={cn(
          "absolute right-4 top-4",
          "flex size-8 shrink-0 items-center justify-center rounded-lg",
          "transition-transform duration-200",
          iconBg,
          iconColor,
        )}
      >
        <Icon
          aria-hidden="true"
          className="size-4.5"
        />
      </span>

      {isActive && (
        <span
          className="pointer-events-none absolute inset-x-3 bottom-0 h-[3px] rounded-full"
          style={{
            backgroundColor:
              color,
          }}
        />
      )}
    </Card>
  );
}