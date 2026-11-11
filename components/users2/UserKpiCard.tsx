"use client";

import * as React from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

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
  const clickable = typeof onClick === "function";

  return (
    <div
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={clickable ? (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.();
        }
      } : undefined}
      aria-pressed={clickable ? isActive : undefined}
      className={cn(
        "group relative flex min-h-[120px] w-full flex-col justify-between text-left",
        "rounded-2xl border bg-white dark:bg-card p-4.5 select-none",
        "shadow-[0_4px_0_rgba(30,41,75,.03),0_10px_25px_rgba(30,41,75,.06)]",
        "transition-all duration-300",
        clickable && [
          "cursor-pointer",
          "hover:-translate-y-0.5",
          "hover:shadow-[0_10px_30px_rgba(30,41,75,.10)]",
          "active:translate-y-0",
        ],
        isActive
          ? "border-slate-300 dark:border-slate-700 ring-2 ring-primary/40"
          : "border-slate-200 dark:border-slate-800",
        className
      )}
      style={{
        borderTopColor: color,
        borderTopWidth: 3,
      }}
    >
      {/* Top Row: Title on Left, Tinted Icon Badge on Top-Right */}
      <div className="flex items-start justify-between gap-3 w-full">
        <span className="block whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate leading-snug">
          {title}
        </span>
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-xl shadow-2xs",
            "transition-transform duration-200 group-hover:scale-105",
            iconBg,
            iconColor
          )}
        >
          <Icon aria-hidden="true" className="size-4" />
        </span>
      </div>

      {/* Middle Row: Large Value */}
      <div className="mt-2 mb-1">
        <h2 className="block leading-none tracking-tight text-[#252d55] dark:text-slate-100">
          <span className="text-3xl font-bold">{count}</span>
        </h2>
      </div>

      {/* Bottom Row: Caption */}
      {caption && (
        <div className="truncate text-xs text-slate-400 dark:text-slate-500 mt-auto font-medium">
          {caption}
        </div>
      )}
    </div>
  );
}