import * as React from "react";
import { cn } from "./utils";
import { AlertCircle } from "lucide-react";

interface InputProps extends React.ComponentProps<"input"> {
  label?: string;
  error?: string;
  description?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, label, error, description, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label className="text-[16px] leading-[1.5] font-semibold text-foreground">
            {label}
            {props.required && <span className="text-destructive ml-1">*</span>}
          </label>
        )}
        <div className="relative w-full">
          <input
            type={type}
            data-slot="input"
            ref={ref}
            className={cn(
              "flex min-h-[56px] w-full rounded-[6px] bg-surface-2 px-4 py-3 text-[18px] transition-all outline-none",
              "shadow-[inset_0_1px_3px_rgba(38,44,80,0.1)]",
              "placeholder:text-muted-foreground",
              "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent focus-visible:ring-offset-2",
              "disabled:cursor-not-allowed disabled:opacity-40",
              error ? "border-[1.5px] border-destructive pr-10" : "border-[1.5px] border-border/80",
              className
            )}
            {...props}
          />
          {error && (
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <AlertCircle className="size-5 text-destructive" />
            </div>
          )}
        </div>
        {description && !error && (
          <p className="text-[15px] leading-[1.5] text-muted-foreground">{description}</p>
        )}
        {error && (
          <p className="text-[15px] leading-[1.5] text-destructive font-medium">{error}</p>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

export { Input };
