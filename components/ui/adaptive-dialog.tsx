"use client";

import { useRef, useSyncExternalStore, type ReactNode } from "react";
import { Dialog, DialogContent, DialogTitle } from "./dialog";

const touchQuery = "(max-width: 47.999rem), (any-pointer: coarse)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia?.(touchQuery);
  media?.addEventListener?.("change", onChange);
  return () => media?.removeEventListener?.("change", onChange);
}

function getTouchPresentation() {
  return window.matchMedia?.(touchQuery).matches ?? false;
}

export function AdaptiveDialog({ open, onClose, label, className, children, showCloseButton }: {
  open: boolean;
  onClose: () => void;
  label: string;
  className?: string;
  showCloseButton?: boolean;
  children: ReactNode;
}) {
  const touch = useSyncExternalStore(subscribe, getTouchPresentation, () => false);
  const opener = useRef<HTMLElement | null>(null);

  if (!touch) {
    return open ? <div role="dialog" aria-label={label} className={className}>{children}</div> : null;
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent
        className={showCloseButton === false ? "gap-3 p-4" : "gap-3 p-4 pt-12"}
        showCloseButton={showCloseButton}
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }}
        onCloseAutoFocus={(event) => {
          if (opener.current?.isConnected) {
            event.preventDefault();
            opener.current.focus();
          }
        }}
      >
        <DialogTitle className="sr-only">{label}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}
