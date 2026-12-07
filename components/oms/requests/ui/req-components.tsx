import React, { forwardRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Info,
  Minus,
  Plus,
  Search,
  X,
  XCircle,
  HelpCircle,
  FileText
} from "lucide-react";

// 1. Buttons
const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary/90",
        secondary: "border border-input bg-card dark:bg-background hover:bg-accent hover:text-accent-foreground",
        accent: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        quiet: "bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground shadow-none",
      },
    },
    defaultVariants: {
      variant: "primary",
    },
  }
);

export interface ReqButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  disabledReason?: string;
}

export const ReqButton = forwardRef<HTMLButtonElement, ReqButtonProps>(
  ({ className, variant, disabled, disabledReason, children, ...props }, ref) => {
    return (
      <div className="inline-flex items-center gap-2">
        <button
          ref={ref}
          className={cn(buttonVariants({ variant, className }), disabled && "opacity-50 cursor-not-allowed")}
          disabled={disabled}
          {...props}
        >
          {children}
        </button>
        {disabled && disabledReason && (
          <span className="text-sm text-muted-foreground">{disabledReason}</span>
        )}
      </div>
    );
  }
);
ReqButton.displayName = "ReqButton";

// 2. Form Field Wrapper
export function ReqField({
  label,
  required,
  helper,
  error,
  children,
  htmlFor,
}: {
  label: string;
  required?: boolean;
  helper?: string;
  error?: string;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      <label htmlFor={htmlFor} className="flex items-center gap-2">
        <span className="text-sm font-semibold text-foreground">{label}</span>
        {required && <span className="text-xs text-muted-foreground">(Required)</span>}
      </label>
      {helper && <p className="text-sm text-muted-foreground">{helper}</p>}
      {children}
      {error && (
        <div className="flex items-start gap-1.5 text-destructive mt-1" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}
    </div>
  );
}

// 3. Inputs
const inputBaseStyles = "flex h-10 w-full rounded-md border border-input bg-card dark:bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

export const ReqInput = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    return <input ref={ref} className={cn(inputBaseStyles, className)} {...props} />;
  }
);
ReqInput.displayName = "ReqInput";

export const ReqMoneyInput = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, value, onChange, ...props }, ref) => {
    return (
      <div className="relative flex items-center">
        <span className="absolute left-3 text-sm font-medium text-muted-foreground">AED</span>
        <input
          ref={ref}
          className={cn(inputBaseStyles, "pl-11", className)}
          value={value}
          onChange={onChange}
          {...props}
        />
      </div>
    );
  }
);
ReqMoneyInput.displayName = "ReqMoneyInput";

export function ReqNumberInput({ value, onChange, min, max }: { value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  const dec = () => onChange(Math.max(min ?? -Infinity, value - 1));
  const inc = () => onChange(Math.min(max ?? Infinity, value + 1));

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={dec}
        className="flex items-center justify-center w-10 h-10 shrink-0 rounded-md border border-input bg-card dark:bg-background hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Minus className="w-4 h-4 text-foreground" />
      </button>
      <input
        type="text"
        value={value}
        onChange={(e) => {
          const val = parseInt(e.target.value.replace(/\D/g, ''), 10);
          if (!isNaN(val)) onChange(val);
        }}
        className={cn(inputBaseStyles, "text-center w-20 font-semibold")}
      />
      <button
        type="button"
        onClick={inc}
        className="flex items-center justify-center w-10 h-10 shrink-0 rounded-md border border-input bg-card dark:bg-background hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Plus className="w-4 h-4 text-foreground" />
      </button>
    </div>
  );
}

export interface ReqSelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

export function ReqSelect({
  value,
  onChange,
  options,
  placeholder = "Select an option...",
  disabled = false,
  className,
  id,
}: {
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: Array<string | ReqSelectOption>;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}) {
  return (
    <div className="relative w-full">
      <select
        id={id}
        disabled={disabled}
        className={cn(
          inputBaseStyles,
          "appearance-none pr-10 cursor-pointer disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground",
          className
        )}
        value={value ?? ""}
        onChange={onChange}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((opt) => {
          if (typeof opt === "string") {
            return (
              <option key={opt} value={opt}>
                {opt}
              </option>
            );
          }
          return (
            <option key={opt.value} value={opt.value}>
              {opt.label}{opt.sublabel ? ` — ${opt.sublabel}` : ""}
            </option>
          );
        })}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
    </div>
  );
}

// 5. Date Input
export function ReqDateInput({ value }: { value?: string }) {
  return (
    <div className="flex items-center gap-2 w-full">
      <input
        type="text"
        placeholder="DD MMM YYYY"
        defaultValue={value}
        className={cn(inputBaseStyles, "flex-1")}
      />
      <ReqButton variant="secondary" type="button" className="shrink-0">
        <Calendar className="w-4 h-4 mr-2" /> Select
      </ReqButton>
    </div>
  );
}

// 6. Chip Input
export function ReqChipInput({
  skills,
  onRemove,
  onAdd,
}: {
  skills: string[];
  onRemove?: (s: string) => void;
  onAdd?: (s: string) => void;
}) {
  const [inputValue, setInputValue] = React.useState("");

  const handleAdd = () => {
    const trimmed = inputValue.trim();
    if (trimmed && onAdd) {
      onAdd(trimmed);
      setInputValue("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {skills.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {skills.map((s) => (
            <div
              key={s}
              className="flex items-center bg-accent text-accent-foreground rounded-full pl-3 pr-1 py-1 text-sm font-medium"
            >
              <span>{s}</span>
              <button
                type="button"
                onClick={() => onRemove?.(s)}
                className="w-6 h-6 ml-1 flex items-center justify-center rounded-full hover:bg-background/20 focus:outline-none"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type skill and press Add..."
            className={cn(inputBaseStyles, "pl-9")}
          />
        </div>
        <ReqButton variant="secondary" type="button" onClick={handleAdd}>
          Add
        </ReqButton>
      </div>
    </div>
  );
}

// 7. Raised Card
export function ReqCard({ children, title, subtitle, badge }: { children: React.ReactNode, title?: string, subtitle?: string, badge?: number | string }) {
  return (
    <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-6 relative overflow-hidden">
      {(title || subtitle) && (
        <div className="flex items-start gap-4 mb-4 pb-4 border-b">
          {badge && (
            <div className="w-8 h-8 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
              {badge}
            </div>
          )}
          <div>
            {title && <h3 className="text-lg font-semibold">{title}</h3>}
            {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

// 8. Stepper
export function ReqStepper({ steps, current }: { steps: string[], current: number }) {
  return (
    <div className="flex items-center w-full max-w-3xl mx-auto relative">
      <div className="absolute left-0 right-0 top-4 h-0.5 bg-border -z-10" />
      {steps.map((step, i) => {
        const isDone = i < current;
        const isCurrent = i === current;
        return (
          <div key={step} className="flex-1 flex flex-col items-center relative gap-2">
            <button
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isDone ? "bg-primary border-primary text-primary-foreground cursor-pointer" :
                  isCurrent ? "bg-card dark:bg-background border-primary text-primary cursor-default" :
                    "bg-card dark:bg-background border-border text-muted-foreground cursor-default"
              )}
              disabled={!isDone}
            >
              {isDone ? <CheckCircle2 className="w-4 h-4" /> : (i + 1)}
            </button>
            <div className="text-center">
              <p className={cn("text-sm font-medium", isCurrent ? "text-foreground" : "text-muted-foreground")}>
                {step}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// 9. Status Badge
export function ReqStatusBadge({ status, label }: { status: "success" | "warning" | "danger" | "info" | "draft" | "accent", label: string }) {
  const map = {
    success: { bg: "bg-emerald-100 text-emerald-800 border-emerald-200", icon: CheckCircle2 },
    warning: { bg: "bg-amber-100 text-amber-800 border-amber-200", icon: Clock },
    danger: { bg: "bg-red-100 text-red-800 border-red-200", icon: XCircle },
    info: { bg: "bg-blue-100 text-blue-800 border-blue-200", icon: Info },
    draft: { bg: "bg-slate-100 text-slate-800 border-slate-200", icon: FileText },
    accent: { bg: "bg-indigo-100 text-indigo-800 border-indigo-200", icon: FileText },
  };
  const config = map[status] || map.draft;
  const Icon = config.icon;

  return (
    <div className={cn("inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border", config.bg)}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {label}
    </div>
  );
}

// 10. Banner
export function ReqBanner({ type, title, children }: { type: "success" | "warning" | "danger" | "info", title: string, children?: React.ReactNode }) {
  const map = {
    success: { bg: "bg-emerald-50 border-emerald-200 text-emerald-900", iconColor: "text-emerald-600", icon: CheckCircle2 },
    warning: { bg: "bg-amber-50 border-amber-200 text-amber-900", iconColor: "text-amber-600", icon: AlertCircle },
    danger: { bg: "bg-red-50 border-red-200 text-red-900", iconColor: "text-red-600", icon: XCircle },
    info: { bg: "bg-blue-50 border-blue-200 text-blue-900", iconColor: "text-blue-600", icon: Info },
  };
  const config = map[type];
  const Icon = config.icon;

  return (
    <div className={cn("rounded-lg p-4 flex items-start gap-3 border", config.bg)}>
      <Icon className={cn("w-5 h-5 shrink-0 mt-0.5", config.iconColor)} />
      <div className="flex-1">
        <h4 className="text-sm font-semibold">{title}</h4>
        {children && <div className="mt-1 text-sm opacity-90">{children}</div>}
      </div>
    </div>
  );
}

// 11. Switch / Toggle
export function ReqSwitch({ checked, onChange, label = "Yes", offLabel = "No" }: { checked: boolean, onChange: (v: boolean) => void, label?: string, offLabel?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md p-1"
    >
      <div className={cn(
        "relative w-10 h-5 rounded-full transition-colors",
        checked ? "bg-primary" : "bg-input"
      )}>
        <div className={cn(
          "absolute top-0.5 left-0.5 w-4 h-4 bg-card dark:bg-background rounded-full shadow-sm transition-transform",
          checked ? "translate-x-5" : "translate-x-0"
        )} />
      </div>
      <span className="text-sm font-medium text-foreground select-none">
        {checked ? label : offLabel}
      </span>
    </button>
  );
}

// 12. Dialog Preview (Static)
export function ReqDialogPreview() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="touch-sheet overflow-y-auto bg-card dark:bg-background w-full max-w-md rounded-lg shadow-lg border p-6">
        <h2 className="text-lg font-semibold text-foreground mb-2">Send this request for approval?</h2>
        <p className="text-sm text-muted-foreground mb-6">
          This will send Line 1 to Sarah Ahmed (Line Manager) for review. You can withdraw the line later if you need to make changes before HR approves it.
        </p>
        <div className="flex items-center justify-end gap-2">
          <ReqButton variant="quiet">Cancel</ReqButton>
          <ReqButton variant="primary">Send for approval</ReqButton>
        </div>
      </div>
    </div>
  );
}

// 13. Toast Preview (Static)
export function ReqToastPreview() {
  return (
    <div className="fixed bottom-6 right-6 z-50 w-full max-w-sm bg-card dark:bg-background rounded-lg shadow-lg border p-4 flex items-start gap-3">
      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-semibold text-foreground">Line 1 saved</p>
        <p className="text-sm text-muted-foreground mt-1">You can continue editing or return later.</p>
      </div>
      <button className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

// 14. Sticky Action Bar
export function ReqActionBar() {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-card dark:bg-background border-t shadow-sm p-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <ReqButton variant="secondary">Back</ReqButton>
        <span className="text-sm text-muted-foreground flex items-center gap-1.5"><Clock className="w-4 h-4" /> Saved at 10:42</span>
      </div>
      <div className="flex items-center gap-3">
        <ReqButton variant="quiet">Save as draft</ReqButton>
        <ReqButton variant="primary">Next step</ReqButton>
      </div>
    </div>
  );
}

// 15. Help Box
export function ReqHelpBox() {
  return (
    <div className="bg-accent/50 rounded-lg border p-4">
      <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground mb-1">
        <HelpCircle className="w-4 h-4 text-primary" />
        Need help with this section?
      </h4>
      <p className="text-sm text-muted-foreground">
        Choose <b>Time & Materials</b> if you are paying an hourly or daily rate. Choose <b>Staff Augmentation</b> if this is a dedicated full-time resource on a monthly contract.
      </p>
    </div>
  );
}

// 16. Progress Bar
export function ReqProgressBar({ current, total, label }: { current: number, total: number, label: string }) {
  const pct = Math.round((current / total) * 100);
  return (
    <div className="flex flex-col gap-1.5 w-full max-w-sm">
      <div className="flex items-center justify-between text-sm font-semibold text-foreground">
        <span>{label}</span>
        <span>{current} of {total}</span>
      </div>
      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full bg-primary transition-all duration-500 rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
