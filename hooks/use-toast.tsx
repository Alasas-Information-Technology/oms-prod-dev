"use client";

import * as React from "react";

type ToastActionElement = React.ReactElement<{
  altText: string;
  onClick?: () => void;
}>;

export interface Toast {
  id: string;
  title?: string;
  description?: string;
  action?: ToastActionElement;
  variant?: "default" | "destructive";
}

interface ToastContextValue {
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
    info: (message: string) => void;
    warning: (message: string) => void;
  };
}

const ToastContext = React.createContext<ToastContextValue | undefined>(undefined);

export function useToast() {
  const context = React.useContext(ToastContext);
  if (!context) {
    return {
      toast: {
        success: () => {},
        error: () => {},
        info: () => {},
        warning: () => {},
      },
    };
  }
  return context;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const addToast = React.useCallback(
    (variant: Toast["variant"], message: string) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((prev) => [...prev, { id, variant, title: message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3000);
    },
    [],
  );

  const value = React.useMemo(
    () => ({
      toast: {
        success: (message: string) => addToast("default", message),
        error: (message: string) => addToast("destructive", message),
        info: (message: string) => addToast("default", message),
        warning: (message: string) => addToast("destructive", message),
      },
    }),
    [addToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed inset-0 z-50 flex flex-col gap-2 p-4 sm:p-6 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto rounded-lg border border-border bg-card text-foreground p-3 text-sm shadow-lg"
          >
            {t.title}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

