"use client";

import { cn } from "@/lib/utils";
import * as React from "react";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type StepState = "completed" | "active" | "inactive";

export interface StepperContextValue {
  activeStep: number;
  setActiveStep: (step: number) => void;
  orientation: "horizontal" | "vertical";
  indicators?: {
    completed?: React.ReactNode;
    active?: React.ReactNode;
    inactive?: React.ReactNode;
    loading?: React.ReactNode;
  };
  registerTrigger: (node: HTMLButtonElement) => void;
  triggerNodes: HTMLButtonElement[];
  focusNext?: (currentIdx: number) => void;
  focusPrev?: (currentIdx: number) => void;
  focusFirst?: () => void;
  focusLast?: () => void;
}

const StepperContext = createContext<StepperContextValue | null>(null);

export function useStepper() {
  const context = useContext(StepperContext);
  if (!context) {
    throw new Error("useStepper must be used within a Stepper");
  }
  return context;
}

export interface StepItemContextValue {
  step: number;
  state: StepState;
  isDisabled: boolean;
  isLoading: boolean;
}

const StepItemContext = createContext<StepItemContextValue | null>(null);

export function useStepItem() {
  const context = useContext(StepItemContext);
  if (!context) {
    throw new Error("useStepItem must be used within a StepperItem");
  }
  return context;
}

/* ─────────────────────────────────────────────────────────
 * Stepper Root
 * ───────────────────────────────────────────────────────── */
export interface StepperProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
  defaultValue?: number;
  onValueChange?: (step: number) => void;
  orientation?: "horizontal" | "vertical";
  indicators?: {
    completed?: React.ReactNode;
    active?: React.ReactNode;
    inactive?: React.ReactNode;
    loading?: React.ReactNode;
  };
}

export function Stepper({
  value,
  defaultValue = 1,
  onValueChange,
  orientation = "horizontal",
  indicators,
  className,
  children,
  ...props
}: StepperProps) {
  const [internalStep, setInternalStep] = useState(defaultValue);
  const isControlled = value !== undefined;
  const activeStep = isControlled ? value : internalStep;

  const setActiveStep = React.useCallback(
    (step: number) => {
      if (!isControlled) {
        setInternalStep(step);
      }
      onValueChange?.(step);
    },
    [isControlled, onValueChange]
  );

  const [triggerNodes, setTriggerNodes] = useState<HTMLButtonElement[]>([]);

  const registerTrigger = React.useCallback((node: HTMLButtonElement) => {
    setTriggerNodes((prev) => {
      if (!prev.includes(node)) {
        return [...prev, node];
      }
      return prev;
    });
  }, []);

  const focusNext = React.useCallback(
    (currentIdx: number) => {
      const nextIdx = (currentIdx + 1) % triggerNodes.length;
      triggerNodes[nextIdx]?.focus();
    },
    [triggerNodes]
  );

  const focusPrev = React.useCallback(
    (currentIdx: number) => {
      const prevIdx =
        (currentIdx - 1 + triggerNodes.length) % triggerNodes.length;
      triggerNodes[prevIdx]?.focus();
    },
    [triggerNodes]
  );

  const focusFirst = React.useCallback(() => {
    triggerNodes[0]?.focus();
  }, [triggerNodes]);

  const focusLast = React.useCallback(() => {
    triggerNodes[triggerNodes.length - 1]?.focus();
  }, [triggerNodes]);

  const contextValue = useMemo<StepperContextValue>(
    () => ({
      activeStep,
      setActiveStep,
      orientation,
      indicators,
      registerTrigger,
      triggerNodes,
      focusNext,
      focusPrev,
      focusFirst,
      focusLast,
    }),
    [
      activeStep,
      setActiveStep,
      orientation,
      indicators,
      registerTrigger,
      triggerNodes,
      focusNext,
      focusPrev,
      focusFirst,
      focusLast,
    ]
  );

  return (
    <StepperContext.Provider value={contextValue}>
      <div
        data-slot="stepper"
        data-orientation={orientation}
        className={cn(
          "w-full data-[orientation=vertical]:flex data-[orientation=vertical]:flex-col",
          className
        )}
        {...props}
      >
        {children}
      </div>
    </StepperContext.Provider>
  );
}

/* ─────────────────────────────────────────────────────────
 * Stepper Nav
 * ───────────────────────────────────────────────────────── */
export interface StepperNavProps extends React.HTMLAttributes<HTMLElement> { }

export function StepperNav({ className, children, ...props }: StepperNavProps) {
  const { activeStep, orientation } = useStepper();

  return (
    <nav
      data-slot="stepper-nav"
      role="tablist"
      aria-orientation={orientation}
      data-state={activeStep}
      data-orientation={orientation}
      className={cn(
        "group/stepper-nav flex data-[orientation=horizontal]:w-full data-[orientation=horizontal]:flex-row data-[orientation=vertical]:flex-col",
        className
      )}
      {...props}
    >
      {children}
    </nav>
  );
}

/* ─────────────────────────────────────────────────────────
 * Stepper Item
 * ───────────────────────────────────────────────────────── */
export interface StepperItemProps extends React.HTMLAttributes<HTMLDivElement> {
  step: number;
  completed?: boolean;
  disabled?: boolean;
  loading?: boolean;
}

export function StepperItem({
  step,
  completed,
  disabled = false,
  loading = false,
  className,
  children,
  ...props
}: StepperItemProps) {
  const { activeStep } = useStepper();

  const state: StepState =
    completed !== undefined
      ? completed
        ? "completed"
        : activeStep === step
          ? "active"
          : "inactive"
      : step < activeStep
        ? "completed"
        : activeStep === step
          ? "active"
          : "inactive";

  const isLoading = loading && step === activeStep;

  const itemContext = useMemo<StepItemContextValue>(
    () => ({
      step,
      state,
      isDisabled: disabled,
      isLoading,
    }),
    [step, state, disabled, isLoading]
  );

  return (
    <StepItemContext.Provider value={itemContext}>
      <div
        data-slot="stepper-item"
        data-state={state}
        data-step={step}
        {...(isLoading ? { "data-loading": true } : {})}
        className={cn(
          "group/step relative flex group-data-[orientation=horizontal]/stepper-nav:items-center group-data-[orientation=vertical]/stepper-nav:flex-col group-data-[orientation=vertical]/stepper-nav:items-start",
          className
        )}
        {...props}
      >
        {children}
      </div>
    </StepItemContext.Provider>
  );
}

/* ─────────────────────────────────────────────────────────
 * Stepper Trigger
 * ───────────────────────────────────────────────────────── */
export interface StepperTriggerProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> { }

export function StepperTrigger({
  className,
  children,
  onClick,
  onKeyDown,
  ...props
}: StepperTriggerProps) {
  const {
    activeStep,
    setActiveStep,
    registerTrigger,
    triggerNodes,
    focusNext,
    focusPrev,
    focusFirst,
    focusLast,
  } = useStepper();
  const { step, state, isDisabled, isLoading } = useStepItem();
  const isSelected = activeStep === step;

  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (btnRef.current) {
      registerTrigger(btnRef.current);
    }
  }, [registerTrigger]);

  const myIdx = useMemo(
    () => triggerNodes.findIndex((n) => n === btnRef.current),
    [triggerNodes]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        e.preventDefault();
        if (myIdx !== -1 && focusNext) focusNext(myIdx);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        e.preventDefault();
        if (myIdx !== -1 && focusPrev) focusPrev(myIdx);
        break;
      case "Home":
        e.preventDefault();
        if (focusFirst) focusFirst();
        break;
      case "End":
        e.preventDefault();
        if (focusLast) focusLast();
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        setActiveStep(step);
        break;
    }
    onKeyDown?.(e);
  };

  return (
    <button
      ref={btnRef}
      type="button"
      role="tab"
      id={`stepper-tab-${step}`}
      aria-selected={isSelected}
      aria-controls={`stepper-panel-${step}`}
      tabIndex={isSelected ? 0 : -1}
      data-slot="stepper-trigger"
      data-state={state}
      data-loading={isLoading}
      disabled={isDisabled}
      onClick={(e) => {
        setActiveStep(step);
        onClick?.(e);
      }}
      onKeyDown={handleKeyDown}
      className={cn(
        "inline-flex cursor-pointer items-center outline-none select-none text-left w-full transition-all duration-150",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* ─────────────────────────────────────────────────────────
 * Stepper Indicator
 * Supports both circle badges and c-stepper-42 thin vertical status bars!
 * ───────────────────────────────────────────────────────── */
export interface StepperIndicatorProps
  extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
}

export function StepperIndicator({
  children,
  className,
  ...props
}: StepperIndicatorProps) {
  const { state, isLoading, step } = useStepItem();
  const { indicators } = useStepper();

  const renderedContent = useMemo(() => {
    if (isLoading && indicators?.loading) {
      return indicators.loading;
    }
    if (state === "completed" && indicators?.completed) {
      return indicators.completed;
    }
    if (state === "active" && indicators?.active) {
      return indicators.active;
    }
    if (state === "inactive" && indicators?.inactive) {
      return indicators.inactive;
    }
    return children;
  }, [state, isLoading, indicators, children]);

  return (
    <div
      data-slot="stepper-indicator"
      data-state={state}
      className={cn(
        "relative flex shrink-0 items-center justify-center transition-all duration-200",
        className
      )}
      {...props}
    >
      {renderedContent}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
 * Stepper Separator
 * ───────────────────────────────────────────────────────── */
export interface StepperSeparatorProps
  extends React.HTMLAttributes<HTMLDivElement> { }

export function StepperSeparator({
  className,
  ...props
}: StepperSeparatorProps) {
  const stepContext = useContext(StepItemContext);
  const state = stepContext?.state;

  return (
    <div
      data-slot="stepper-separator"
      data-state={state}
      className={cn(
        "bg-border transition-colors duration-200",
        "group-data-[orientation=horizontal]/stepper-nav:h-0.5 group-data-[orientation=horizontal]/stepper-nav:flex-1 group-data-[orientation=horizontal]/stepper-nav:mx-2",
        "group-data-[orientation=vertical]/stepper-nav:w-0.5 group-data-[orientation=vertical]/stepper-nav:min-h-6",
        "group-data-[state=completed]/step:bg-emerald-500",
        className
      )}
      {...props}
    />
  );
}

/* ─────────────────────────────────────────────────────────
 * Stepper Title
 * ───────────────────────────────────────────────────────── */
export interface StepperTitleProps
  extends React.HTMLAttributes<HTMLHeadingElement> { }

export function StepperTitle({
  children,
  className,
  ...props
}: StepperTitleProps) {
  const { state } = useStepItem();

  return (
    <h3
      data-slot="stepper-title"
      data-state={state}
      className={cn(
        "text-sm font-semibold leading-tight transition-colors",
        state === "active" && "text-primary font-bold",
        state === "completed" && "text-foreground",
        state === "inactive" && "text-muted-foreground",
        className
      )}
      {...props}
    >
      {children}
    </h3>
  );
}

/* ─────────────────────────────────────────────────────────
 * Stepper Description
 * ───────────────────────────────────────────────────────── */
export interface StepperDescriptionProps
  extends React.HTMLAttributes<HTMLDivElement> { }

export function StepperDescription({
  children,
  className,
  ...props
}: StepperDescriptionProps) {
  const { state } = useStepItem();

  return (
    <div
      data-slot="stepper-description"
      data-state={state}
      className={cn(
        "text-xs text-muted-foreground leading-normal transition-colors",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
 * Stepper Panel (Content wrapper)
 * ───────────────────────────────────────────────────────── */
export interface StepperPanelProps
  extends React.HTMLAttributes<HTMLDivElement> { }

export function StepperPanel({
  children,
  className,
  ...props
}: StepperPanelProps) {
  const { activeStep } = useStepper();

  return (
    <div
      data-slot="stepper-panel"
      data-state={activeStep}
      className={cn("w-full", className)}
      {...props}
    >
      {children}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
 * Stepper Content (Active step view)
 * ───────────────────────────────────────────────────────── */
export interface StepperContentProps
  extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  forceMount?: boolean;
}

export function StepperContent({
  value,
  forceMount,
  children,
  className,
  ...props
}: StepperContentProps) {
  const { activeStep } = useStepper();
  const isActive = value === activeStep;

  if (!forceMount && !isActive) {
    return null;
  }

  return (
    <div
      role="tabpanel"
      id={`stepper-panel-${value}`}
      aria-labelledby={`stepper-tab-${value}`}
      data-slot="stepper-content"
      data-state={activeStep}
      hidden={!isActive && forceMount}
      className={cn(
        "w-full animate-in fade-in duration-200",
        className,
        !isActive && forceMount && "hidden"
      )}
      {...props}
    >
      {children}
    </div>
  );
}
