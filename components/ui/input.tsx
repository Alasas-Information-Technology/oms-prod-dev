import * as React from "react";
import { cn } from "./utils";
import { AlertCircle } from "lucide-react";

interface InputProps extends React.ComponentProps<"input"> {
  label?: string;
  error?: string;
  description?: string;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, label, error, description, startIcon, endIcon, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label className="text-[16px] leading-[1.5] font-semibold text-foreground">
            {label}
            {props.required && <span className="text-destructive ml-1">*</span>}
          </label>
        )}
        <div className="relative w-full">
          {startIcon && (
            <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-muted-foreground">
              {startIcon}
            </div>
          )}
          <input
            type={type}
            data-slot="input"
            ref={ref}
            className={cn(
              "flex min-h-[56px] w-full rounded-md bg-surface-2 px-4 py-3 text-[18px] transition-all outline-none",
              "shadow-[inset_0_1px_3px_rgba(38,44,80,0.1)]",
              "placeholder:text-muted-foreground",
              "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent focus-visible:ring-offset-2",
              "disabled:cursor-not-allowed disabled:opacity-40",
              startIcon && "pl-11",
              (error || endIcon) && "pr-11",
              error ? "border-[1.5px] border-destructive" : "border-[1.5px] border-border/80",
              className
            )}
            {...props}
          />
          {error ? (
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <AlertCircle className="size-5 text-destructive" />
            </div>
          ) : endIcon ? (
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground">
              {endIcon}
            </div>
          ) : null}
        </div>
        {description && !error && (
          <p className="text-[15px] leading-[1.5] text-muted-foreground">{description}</p>
        )}
        {error && (
          <p className="text-[15px] leading-[1.5] text-destructive font-medium flex items-center gap-1.5 mt-0.5">
            <AlertCircle className="size-4 shrink-0 text-destructive" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

export { Input };
