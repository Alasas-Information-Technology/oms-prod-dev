"use client";

import { useEffect, useState } from "react";
import { Check, FileText, ScanLine } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const SCAN_PHASES = [
  { label: "Securing & uploading documents", afterSec: 0 },
  { label: "Detecting orientation & enhancing image", afterSec: 2 },
  { label: "Reading MRZ & Arabic / English text", afterSec: 5 },
  { label: "Extracting name, ID & expiry dates", afterSec: 10 },
] as const;

interface DocumentScanningModalProps {
  open: boolean;
  files: Array<{ label: string; name: string }>;
}

export function DocumentScanningModal({
  open,
  files,
}: DocumentScanningModalProps) {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!open) return;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 250);
    return () => {
      window.clearInterval(timer);
      setElapsedSec(0);
    };
  }, [open]);

  const activePhaseIndex = SCAN_PHASES.reduce(
    (acc, phase, idx) => (elapsedSec >= phase.afterSec ? idx : acc),
    0,
  );

  return (
    <Dialog open={open}>
      <DialogContent
        showCloseButton={false}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        className="sm:max-w-md overflow-hidden p-6"
      >
        <DialogHeader className="text-start">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary dark:bg-primary/15 dark:text-primary">
                <ScanLine className="size-4.5" aria-hidden="true" />
              </span>
              <DialogTitle className="text-lg font-semibold font-display text-foreground">
                Reading your documents
              </DialogTitle>
            </div>
            <span className="rounded-full border border-border/70 bg-muted/50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">
              {elapsedSec}s
            </span>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Please keep this tab open while we securely extract identity fields for you to review.
          </DialogDescription>
        </DialogHeader>

        {/* Animated OCR Scanner Stage */}
        <div
          className="relative mx-auto w-full max-w-[320px] overflow-hidden rounded-xl border border-border/80 bg-muted/35 p-4 dark:bg-muted/20"
          aria-hidden="true"
        >
          {/* Viewfinder corner brackets */}
          <span className="absolute left-2.5 top-2.5 h-4 w-4 rounded-tl-md border-l-2 border-t-2 border-secondary dark:border-primary" />
          <span className="absolute right-2.5 top-2.5 h-4 w-4 rounded-tr-md border-r-2 border-t-2 border-secondary dark:border-primary" />
          <span className="absolute bottom-2.5 left-2.5 h-4 w-4 rounded-bl-md border-b-2 border-l-2 border-secondary dark:border-primary" />
          <span className="absolute bottom-2.5 right-2.5 h-4 w-4 rounded-br-md border-b-2 border-r-2 border-secondary dark:border-primary" />

          {/* Stylized ID / Passport card silhouette */}
          <div className="relative space-y-3 rounded-lg border border-border/70 bg-card p-3.5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="h-2.5 w-24 rounded-full bg-secondary/20 dark:bg-primary/25" />
              <div className="h-2.5 w-10 rounded-full bg-muted" />
            </div>

            <div className="flex gap-3">
              {/* Photo silhouette */}
              <div className="flex h-16 w-13 shrink-0 flex-col items-center justify-end overflow-hidden rounded-md border border-border/60 bg-muted/60">
                <div className="mb-0.5 size-5 rounded-full bg-muted-foreground/25" />
                <div className="h-5 w-9 rounded-t-full bg-muted-foreground/25" />
              </div>

              {/* Extracted field lines */}
              <div className="flex-1 space-y-2 pt-0.5">
                <div className="h-2 w-12 rounded-full bg-muted" />
                <div className={`h-2.5 w-full rounded-full transition-colors duration-300 ${activePhaseIndex >= 2 ? "bg-emerald-500/35" : "bg-muted-foreground/15"}`} />
                <div className="h-2 w-16 rounded-full bg-muted" />
                <div className={`h-2.5 w-4/5 rounded-full transition-colors duration-300 ${activePhaseIndex >= 3 ? "bg-sky-500/40" : "bg-muted-foreground/15"}`} />
              </div>
            </div>

            {/* Bottom MRZ lines */}
            <div className="space-y-1.5 border-t border-border/50 pt-2.5 font-mono">
              <div className={`h-2 w-full rounded-sm transition-colors duration-300 ${activePhaseIndex >= 2 ? "bg-secondary/35 dark:bg-primary/35" : "bg-muted"}`} />
              <div className={`h-2 w-11/12 rounded-sm transition-colors duration-300 ${activePhaseIndex >= 2 ? "bg-secondary/25 dark:bg-primary/25" : "bg-muted"}`} />
            </div>
          </div>

          {/* Sweeping laser scan beam (GPU transform only) */}
          <div className="ocr-scan-beam pointer-events-none absolute inset-x-3 top-3 h-0.5 rounded-full bg-emerald-500 shadow-[0_0_12px_2px_rgba(16,185,129,0.55)] motion-reduce:hidden" />
        </div>

        {/* Active file pills */}
        {files.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {files.map((f) => (
              <span
                key={`${f.label}-${f.name}`}
                className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-border/70 bg-muted/35 px-2.5 py-1 text-xs text-foreground"
              >
                <FileText className="size-3.5 shrink-0 text-secondary dark:text-primary" aria-hidden="true" />
                <span className="font-semibold">{f.label}:</span>
                <span className="max-w-[160px] truncate text-muted-foreground">{f.name}</span>
              </span>
            ))}
          </div>
        )}

        {/* Extraction phase checklist */}
        <ol className="space-y-2" aria-live="polite">
          {SCAN_PHASES.map((phase, idx) => {
            const done = idx < activePhaseIndex;
            const active = idx === activePhaseIndex;
            return (
              <li
                key={phase.label}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                  active
                    ? "bg-secondary/8 font-semibold text-foreground dark:bg-primary/10"
                    : done
                      ? "text-emerald-700 dark:text-emerald-300"
                      : "text-muted-foreground/70"
                }`}
              >
                <span
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full ${
                    done
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : active
                        ? "bg-secondary/15 text-secondary dark:bg-primary/20 dark:text-primary"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {done ? (
                    <Check className="size-3" aria-hidden="true" />
                  ) : active ? (
                    <span className="size-2 rounded-full bg-current animate-pulse motion-reduce:animate-none" />
                  ) : (
                    <span className="text-[10px] font-bold tabular-nums">{idx + 1}</span>
                  )}
                </span>
                <span>{phase.label}</span>
              </li>
            );
          })}
        </ol>

        <style jsx>{`
          @keyframes ocrScanSweep {
            0% {
              transform: translateY(0);
              opacity: 0.35;
            }
            12% {
              opacity: 1;
            }
            50% {
              transform: translateY(156px);
              opacity: 1;
            }
            88% {
              opacity: 1;
            }
            100% {
              transform: translateY(0);
              opacity: 0.35;
            }
          }
          .ocr-scan-beam {
            animation: ocrScanSweep 2.4s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
          }
        `}</style>
      </DialogContent>
    </Dialog>
  );
}
