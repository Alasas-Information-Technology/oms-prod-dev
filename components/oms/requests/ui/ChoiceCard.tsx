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
        "relative flex flex-col items-start p-4 border rounded-xl text-left transition-all min-h-[44px]",
        selected
          ? "border-primary bg-primary/5 ring-1 ring-primary/25 shadow-xs"
          : "border-border/80 bg-card hover:bg-muted/30 hover:border-primary/50",
        disabled && "opacity-60 cursor-not-allowed bg-muted/40",
        "focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:outline-none"
      )}
    >
      <div className="flex items-start gap-3 w-full">
        {/* Left Radio indicator matching Image 1 */}
        <div
          className={cn(
            "size-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors",
            selected ? "border-primary" : "border-muted-foreground/40"
          )}
        >
          {selected && <div className="size-2 rounded-full bg-primary" />}
        </div>

        {icon && (
          <div className={cn("shrink-0", selected ? "text-primary" : "text-muted-foreground")}>
            {icon}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className={cn("font-semibold text-sm", selected ? "text-primary" : "text-foreground")}>
            {title}
          </div>
          {caption && (
            <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              {caption}
            </div>
          )}
        </div>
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
