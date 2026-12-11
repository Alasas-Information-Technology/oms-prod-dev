"use client";

import { useTheme } from "next-themes";
import { X } from "lucide-react";
import { Toaster as Sonner, ToasterProps, toast as sonnerToast } from "sonner";

/** The shared notification surface mounted by the root application providers. */
const Toaster = ({ duration, ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  // Enforce minimum 8000ms auto-dismiss per spec section 5
  const resolvedDuration = Math.max(duration ?? 8000, 8000);

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="app-toaster group font-sans"
      containerAriaLabel="Notifications"
      closeButton
      duration={resolvedDuration}
      toastOptions={{
        duration: resolvedDuration,
        className: "font-sans",
        closeButtonAriaLabel: "Dismiss notification",
      }}
      style={
        {
          "--normal-bg": "var(--toast-surface, var(--surface))",
          "--normal-text": "var(--text-primary)",
          "--normal-border": "var(--toast-border, var(--border))",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

/**
 * Wrapped toast function ensuring all custom duration overrides are at least 8000ms.
 */
function createSafeToast() {
  const handler = (message: any, data?: any) => {
    const safeData = data ? { ...data, duration: Math.max(data.duration ?? 8000, 8000) } : { duration: 8000 };
    return sonnerToast(message, safeData);
  };

  Object.assign(handler, sonnerToast);

  handler.success = (message: any, data?: any) => {
    const safeData = data ? { ...data, duration: Math.max(data.duration ?? 8000, 8000) } : { duration: 8000 };
    return sonnerToast.success(message, safeData);
  };
  handler.error = (message: any, data?: any) => {
    const safeData = data ? { ...data, duration: Math.max(data.duration ?? 8000, 8000) } : { duration: 8000 };
    return sonnerToast.error(message, safeData);
  };
  handler.info = (message: any, data?: any) => {
    const safeData = data ? { ...data, duration: Math.max(data.duration ?? 8000, 8000) } : { duration: 8000 };
    return sonnerToast.info(message, safeData);
  };
  handler.warning = (message: any, data?: any) => {
    const safeData = data ? { ...data, duration: Math.max(data.duration ?? 8000, 8000) } : { duration: 8000 };
    return sonnerToast.warning(message, safeData);
  };

  /**
   * The success of a confirmed decision. It carries more weight than a routine
   * success: a drawn check, a success-tinted card and a timer that shows how
   * long the record stays on screen.
   */
  (handler as unknown as DecisionToast).decision = (message: string, data?: { duration?: number }) => {
    const duration = Math.max(data?.duration ?? 8000, 8000);

    return sonnerToast.custom(
      (id) => (
        <div className="decision-toast">
          <span aria-hidden="true" className="decision-toast-mark">
            <svg
              className="decision-toast-check"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.4}
              viewBox="0 0 24 24"
            >
              <path d="M5 12.5 9.5 17 19 7" pathLength={1} />
            </svg>
          </span>

          <p className="decision-toast-text">{message}</p>

          <button
            aria-label="Dismiss notification"
            className="decision-toast-dismiss"
            onClick={() => sonnerToast.dismiss(id)}
            type="button"
          >
            <X className="size-3.5" />
          </button>

          <span
            aria-hidden="true"
            className="decision-toast-timer"
            style={{ animationDuration: `${duration}ms` }}
          />
        </div>
      ),
      { closeButton: false, duration },
    );
  };

  return handler as typeof sonnerToast;
}

type DecisionToast = {
  decision: (message: string, data?: { duration?: number }) => string | number;
};

const toast = createSafeToast() as typeof sonnerToast & DecisionToast;

export { Toaster, toast };
