"use client";

import * as React from "react";
import { Check, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export interface ChoiceCardProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: React.ReactNode;
  title: string;
  caption?: string;
  selected?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  badge?: React.ReactNode;
}

export function ChoiceCard({
  icon,
  title,
  caption,
  selected = false,
  disabled = false,
  disabledReason,
  badge,
  className,
  onClick,
  ...props
}: ChoiceCardProps) {
  const cardContent = (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={disabled}
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className={cn(
        "group relative flex flex-col items-start justify-between text-left p-3.5 rounded-lg border transition-all duration-150",
        "min-h-[56px] w-full select-none cursor-pointer",
        // Focus state without outline ring: border color & background change (§3.12)
        "focus-visible:outline-none focus-visible:border-primary focus-visible:bg-primary-tint/20",
        selected
          ? "border-primary bg-primary-tint/25 text-text-primary shadow-xs"
          : "border-border bg-surface text-text-primary hover:border-primary/50 hover:bg-surface-2",
        disabled && "opacity-55 cursor-not-allowed border-border/60 bg-surface-2/60 hover:border-border/60 hover:bg-surface-2/60",
        className
      )}
      {...props}
    >
      <div className="flex items-start justify-between w-full gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {icon && (
            <span
              className={cn(
                "size-8 rounded-md flex items-center justify-center shrink-0 border transition-colors",
                selected
                  ? "bg-primary text-surface border-primary"
                  : "bg-surface-2 text-text-secondary border-border/80 group-hover:text-primary group-hover:border-primary/40",
                disabled && "text-text-muted border-border/40 bg-surface-2/40"
              )}
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold leading-tight truncate">
                {title}
              </span>
              {badge}
            </div>
            {caption && (
              <p className="text-xs text-text-secondary leading-normal mt-0.5 line-clamp-2">
                {caption}
              </p>
            )}
          </div>
        </div>

        {/* Selected check or disabled helper */}
        <div className="shrink-0 flex items-center gap-1">
          {selected && (
            <span
              className="size-5 rounded-full bg-primary text-surface flex items-center justify-center shadow-2xs"
              aria-label="Selected"
            >
              <Check className="size-3 stroke-[2.5]" aria-hidden="true" />
            </span>
          )}
          {disabled && disabledReason && (
            <HelpCircle
              className="size-4 text-text-muted"
              aria-label={disabledReason}
            />
          )}
        </div>
      </div>
    </button>
  );

  if (disabled && disabledReason) {
    return (
      <TooltipProvider delayDuration={150}>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="w-full">{cardContent}</div>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs max-w-xs bg-surface text-text-primary border-border">
            {disabledReason}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return cardContent;
}

export interface ChoiceCardOption {
  id: string;
  title: string;
  caption?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  disabledReason?: string;
  badge?: React.ReactNode;
}

export interface ChoiceCardGroupProps {
  options: ChoiceCardOption[];
  value?: string;
  onChange?: (value: string) => void;
  columns?: 1 | 2 | 3 | 4;
  className?: string;
  ariaLabel?: string;
}

export function ChoiceCardGroup({
  options,
  value,
  onChange,
  columns = 2,
  className,
  ariaLabel = "Choice options",
}: ChoiceCardGroupProps) {
  const gridColsClass = {
    1: "grid-cols-1",
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  }[columns];

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn("grid gap-3 w-full", gridColsClass, className)}
    >
      {options.map((opt) => (
        <ChoiceCard
          key={opt.id}
          icon={opt.icon}
          title={opt.title}
          caption={opt.caption}
          badge={opt.badge}
          selected={value === opt.id}
          disabled={opt.disabled}
          disabledReason={opt.disabledReason}
          onClick={() => onChange?.(opt.id)}
        />
      ))}
    </div>
  );
}
