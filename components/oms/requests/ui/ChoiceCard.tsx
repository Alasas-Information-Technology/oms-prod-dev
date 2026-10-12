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
}

export function ChoiceCard({
  title,
  caption,
  icon,
  selected,
  disabled,
  disabledReason,
  onClick,
}: ChoiceCardProps) {
  const card = (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative flex flex-col items-start p-4 border rounded-lg text-left transition-colors min-h-[44px]",
        selected
          ? "border-primary bg-primary-tint"
          : "border-border bg-surface hover:bg-surface-2",
        disabled && "opacity-60 cursor-not-allowed bg-surface-2",
        "focus-visible:ring-1 focus-visible:ring-primary focus-visible:bg-surface-2"
      )}
    >
      <div className="flex items-center gap-3 w-full">
        {icon && (
          <div className={cn("shrink-0", selected ? "text-primary" : "text-text-secondary")}>
            {icon}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className={cn("font-medium text-label", selected ? "text-primary" : "text-text-primary")}>
            {title}
          </div>
          {caption && (
            <div className="text-caption text-text-secondary mt-0.5 truncate">
              {caption}
            </div>
          )}
        </div>
      </div>
      {selected && (
        <div className="absolute top-3 right-3 w-4 h-4 rounded-full bg-primary flex items-center justify-center">
          <div className="w-1.5 h-1.5 rounded-full bg-white" />
        </div>
      )}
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
