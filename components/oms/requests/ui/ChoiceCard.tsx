import React from "react";
import { AlertCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface ChoiceCardGroupProps {
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function ChoiceCardGroup({ value, onValueChange, disabled, children, className }: ChoiceCardGroupProps) {
  return (
    <div className={cn("grid grid-cols-2 md:grid-cols-3 gap-3", className)}>
      {React.Children.map(children, (child) => {
        if (React.isValidElement<ChoiceCardProps>(child)) {
          return React.cloneElement(child, {
            selected: child.props.value === value,
            onClick: () => {
              if (!child.props.disabled) {
                if (child.props.onClick) child.props.onClick();
                if (onValueChange && child.props.value) {
                  onValueChange(child.props.value);
                }
              }
            },
          });
        }
        return child;
      })}
    </div>
  );
}

export interface ChoiceCardProps {
  value?: string;
  title: string;
  caption?: string;
  icon?: React.ReactNode;
  selected?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  onClick?: () => void;
  badge?: React.ReactNode;
  trailingTag?: string;
  layout?: "trailing-indicator" | "stacked";
  appearance?: "requisition";
  startText?: string;
  buttonProps?: Omit<React.ComponentPropsWithRef<"button">, "children" | "onClick" | "disabled"> & {
    "data-testid"?: string;
  };
}

export function ChoiceCard({
  title,
  caption,
  icon,
  selected,
  disabled,
  disabledReason,
  onClick,
  badge,
  trailingTag,
  layout,
  appearance,
  startText,
  buttonProps,
}: ChoiceCardProps) {
  const requisition = appearance === "requisition";
  const indicator = (
    <div
      aria-hidden="true"
      className={cn(
        "size-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors",
        selected ? "border-primary" : requisition ? "border-primary/40" : "border-muted-foreground/40"
      )}
    >
      {selected && <div className="size-2 rounded-full bg-primary" />}
    </div>
  );
  const iconNode = icon && (
    <div className={cn("shrink-0", selected ? "text-primary" : "text-muted-foreground")}>
      {icon}
    </div>
  );

  const card = (
    <button
      {...buttonProps}
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative flex flex-col items-start p-4 border rounded-xl text-left transition-all min-h-[44px]",
        requisition && selected && "border-primary bg-primary/20 ring-1 ring-primary/25 shadow-[0_0_15px_color-mix(in_oklab,var(--primary)_60%,transparent)]",
        requisition && !selected && "border-primary/30 bg-primary/5 hover:bg-muted/30 hover:border-primary/50",
        !requisition && (selected
          ? "border-primary bg-primary/5 ring-1 ring-primary/25 shadow-xs"
          : "border-border/80 bg-card hover:bg-muted/30 hover:border-primary/50"),
        disabled && "opacity-60 cursor-not-allowed bg-muted/40",
        "focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:outline-none",
        buttonProps?.className
      )}
    >
      <div className={cn("flex items-start gap-3 w-full", layout === "stacked" && "flex-col")}>
        {layout === "stacked" ? (
          <div className="flex w-full items-center justify-between">
            {iconNode}
            {indicator}
          </div>
        ) : (
          <>
            {!layout && indicator}
            {iconNode}
          </>
        )}
        <div className={cn("flex-1 min-w-0", layout && "[overflow-wrap:anywhere]")}>
          <div className={cn(requisition && "flex items-start justify-between gap-2")}>
            <div className={cn(
              "font-semibold text-sm",
              layout === "stacked" && "font-bold",
              requisition ? "flex flex-col items-start gap-4.5" : badge && "flex flex-wrap items-start justify-between gap-2",
              selected && !layout ? "text-primary" : "text-foreground"
            )}>
              {requisition && (
                <span aria-hidden="true" className={cn(
                  "flex size-7 items-center justify-center rounded-md border border-primary/40 uppercase",
                  selected ? "bg-primary text-primary-foreground" : "bg-surface text-primary"
                )}>{title.trim().charAt(0)}</span>
              )}
              {title}
              {badge}
            </div>
            {requisition && startText && (
              <span className={cn("rounded-full px-2 py-0.5 text-xs text-foreground", selected && "bg-surface")}>
                {startText}
              </span>
            )}
          </div>
          {caption && (
            <div className={cn(
              "text-xs text-muted-foreground mt-0.5 leading-relaxed",
              layout && "mt-1",
              layout === "stacked" && "leading-normal"
            )}>
              {caption}
            </div>
          )}
        </div>
        {layout === "trailing-indicator" && indicator}
      </div>
    </button>
  );

  if (disabled && disabledReason) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="cursor-not-allowed">
              {card}
            </div>
          </TooltipTrigger>
          <TooltipContent className="flex items-center gap-2" sideOffset={4}>
            <AlertCircle className="w-4 h-4 text-warning" />
            <span className="text-label">{disabledReason}</span>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return card;
}
