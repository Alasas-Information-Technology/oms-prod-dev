import * as React from "react";
import { cn } from "./utils";
import { AlertCircle } from "lucide-react";

export interface InputProps extends Omit<React.ComponentProps<"input">, "size"> {
  label?: string;
  error?: string;
  description?: string;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
  inputSize?: "sm" | "default" | "md" | "lg" | "xl";
}

const inputSizeMap = {
  sm: "h-8 px-2.5 text-xs rounded-md",
  md: "h-[38px] px-3.5 text-sm rounded-md",
  lg: "h-11 px-4 text-base rounded-md",
  xl: "h-12 min-h-[48px] px-4 text-base rounded-md",
  default: "h-12 min-h-[48px] px-4 text-base rounded-md",
} as const;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type,
      label,
      error,
      description,
      startIcon,
      endIcon,
      inputSize = "default",
      id,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;
    const isSm = inputSize === "sm";
    const isXl = inputSize === "xl" || inputSize === "default";

    return (
      <div className="relative flex flex-col gap-1 w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs sm:text-sm font-medium text-foreground tracking-tight select-none mb-0.5"
          >
            {label}
            {props.required && <span className="text-destructive ml-1">*</span>}
          </label>
        )}
        <div className="relative w-full">
          {startIcon && (
            <div
              className={cn(
                "absolute inset-y-0 left-0 flex items-center pointer-events-none text-muted-foreground",
                isSm ? "pl-2.5 [&_svg]:size-3.5" : isXl ? "pl-3.5 [&_svg]:size-5" : "pl-3 [&_svg]:size-4"
              )}
            >
              {startIcon}
            </div>
          )}
          <input
            id={inputId}
            type={type}
            data-slot="input"
            ref={ref}
            aria-invalid={Boolean(error)}
            className={cn(
              "flex w-full bg-surface-2 text-foreground transition-all duration-150 ease-out outline-none",
              "border border-border/80 dark:border-[color:var(--field-border)] dark:hover:border-muted-foreground dark:focus-visible:border-ring shadow-2xs placeholder:text-muted-foreground/70 dark:placeholder:text-muted-foreground",
              "hover:border-border hover:bg-surface-2/80",
              "focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 dark:focus-visible:ring-ring/70 focus-visible:border-primary focus-visible:bg-surface dark:focus-visible:bg-card",
              "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted/40",
              inputSizeMap[inputSize],
              startIcon && (isSm ? "pl-8" : isXl ? "pl-11" : "pl-9.5"),
              (error || endIcon) && (isSm ? "pr-8" : isXl ? "pr-11" : "pr-9.5"),
              error && "border-destructive dark:border-destructive dark:hover:border-destructive dark:focus-visible:border-destructive text-destructive focus-visible:ring-destructive/20 focus-visible:border-destructive",
              className
            )}
            {...props}
          />
          {error ? (
            <div
              className={cn(
                "absolute inset-y-0 right-0 flex items-center pointer-events-none text-destructive",
                isSm ? "pr-2.5 [&_svg]:size-3.5" : isXl ? "pr-3.5 [&_svg]:size-5" : "pr-3 [&_svg]:size-4"
              )}
            >
              <AlertCircle />
            </div>
          ) : endIcon ? (
            <div
              className={cn(
                "absolute inset-y-0 right-0 flex items-center text-muted-foreground",
                isSm ? "pr-2.5 [&_svg]:size-3.5" : isXl ? "pr-3.5 [&_svg]:size-5" : "pr-3 [&_svg]:size-4"
              )}
            >
              {endIcon}
            </div>
          ) : null}
        </div>
        {description && !error && (
          <p className="text-xs text-muted-foreground leading-normal mt-0.5">{description}</p>
        )}
        {error && (
          <p className="text-xs text-destructive font-medium flex items-center gap-1.5 leading-normal mt-0.5">
            <AlertCircle className="size-3.5 shrink-0 text-destructive" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

export { Input };
