"use client";

import * as React from "react";
import type { LucideIcon } from "lucide-react";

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
 * Users 2 KPI card standardized to Requisitions MagicCard visual language.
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
  const complementary = getComplementaryColor(color);
  const clickable = typeof onClick === "function";

  return (
    <MagicCard
      gradientColor={`${color}35`}
      gradientFrom={`${complementary}90`}
      gradientTo={`${color}90`}
      onClick={onClick}
      aria-pressed={clickable ? isActive : undefined}
      className={cn(
        "group relative flex min-h-[105px] w-full flex-col justify-between text-left",
        "rounded-lg border border-border/80 bg-card p-4.5 select-none",
        "transition-all duration-200",
        clickable && [
          "cursor-pointer",
          "hover:-translate-y-0.5",
          "active:translate-y-0",
          "hover:shadow-md",
        ],
        isActive && "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background",
        className
      )}
      style={{
        boxShadow: isActive ? `0 8px 24px ${color}28` : undefined,
      }}
    >
      {/* Top Row: Title on Left, Tinted Icon Badge on Top-Right */}
      <div className="flex items-start justify-between gap-3 w-full">
        <span className="block whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate leading-snug">
          {title}
        </span>
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-md shadow-2xs",
            "transition-transform duration-200 group-hover:scale-105",
            iconBg,
            iconColor
          )}
        >
          <Icon aria-hidden="true" className="size-4.5" />
        </span>
      </div>

      {/* Middle Row: Large Value */}
      <div className="mt-2.5 mb-1">
        <h2 className="block leading-none tracking-tight text-foreground">
          <span className="text-3xl sm:text-4xl font-medium">{count}</span>
        </h2>
      </div>

      {/* Bottom Row: Caption */}
      {caption && (
        <div className="truncate text-xs text-muted-foreground mt-auto">
          {caption}
        </div>
      )}

      {isActive && (
        <span
          className="pointer-events-none absolute inset-x-3 bottom-0 h-[2.5px] rounded-full"
          style={{
            backgroundColor: color,
          }}
        />
      )}
    </MagicCard>
  );
}