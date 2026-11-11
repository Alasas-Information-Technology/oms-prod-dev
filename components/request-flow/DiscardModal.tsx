"use client";

import React, { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

interface DiscardModalProps {
  isOpen: boolean;
  isDiscarding: boolean;
  requisitionNo: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DiscardModal({
  isOpen,
  isDiscarding,
  requisitionNo,
  onConfirm,
  onCancel,
}: DiscardModalProps) {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      cancelBtnRef.current?.focus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="discard-modal-title"
      aria-describedby="discard-modal-desc"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
    >
      <div className="w-full max-w-md p-6 rounded-xl border border-border bg-card shadow-lg space-y-4 animate-in fade-in-0 zoom-in-95">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-danger/10 text-danger flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 id="discard-modal-title" className="text-base font-bold text-foreground">
              Discard draft {requisitionNo}?
            </h3>
            <p id="discard-modal-desc" className="text-xs text-muted-foreground">
              This will permanently delete this draft and all answered questions. This action cannot be undone.
            </p>
          </div>
        </div>

        <div className="pt-2 flex justify-end gap-3">
          <button
            ref={cancelBtnRef}
            type="button"
            data-testid="discard-cancel-button"
            disabled={isDiscarding}
            onClick={onCancel}
            className="min-h-[44px] px-4 rounded-lg border border-border bg-background hover:bg-muted text-sm font-medium text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Keep draft
          </button>
          <button
            type="button"
            data-testid="discard-confirm-button"
            disabled={isDiscarding}
            onClick={onConfirm}
            className="min-h-[44px] px-4 rounded-lg bg-danger text-destructive-foreground text-sm font-medium hover:bg-danger/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {isDiscarding ? 'Discarding...' : 'Yes, discard'}
          </button>
        </div>
      </div>
    </div>
  );
}

