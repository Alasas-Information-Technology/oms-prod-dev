"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, ToasterProps, toast as sonnerToast } from "sonner";

/**
 * Skeuomorphic Accessible Toaster (Spec Section 5 & 8)
 *
 * Rules:
 * 1. Minimum auto-dismiss time is 8 seconds (8000ms).
 *    Never auto-dismiss in under 8 seconds so slower readers have sufficient time.
 * 2. Visual styling uses squared edges (--radius-md: 4px) and high-contrast text.
 */
const Toaster = ({ duration, ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  // Enforce minimum 8000ms auto-dismiss per spec section 5
  const resolvedDuration = Math.max(duration ?? 8000, 8000);

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group font-sans"
      duration={resolvedDuration}
      toastOptions={{
        duration: resolvedDuration,
        className: "font-sans text-[16px] rounded-md shadow-md border",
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

  return handler as typeof sonnerToast;
}

const toast = createSafeToast();

export { Toaster, toast };
