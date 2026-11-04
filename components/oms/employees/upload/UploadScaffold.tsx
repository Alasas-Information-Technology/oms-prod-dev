"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  FileText,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { cn } from "@/components/ui/utils";
import { Button } from "@/components/ui/button";

/* ────────────────────────────────────────────────────────────────────────── */
/* Helpers                                                                    */
/* ────────────────────────────────────────────────────────────────────────── */

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  const megabytes = bytes / (1024 * 1024);
  return `${Number.isInteger(megabytes) ? megabytes : megabytes.toFixed(1)} MB`;
}

/**
 * Turns a percentage into a friendly "about 12s left" estimate.
 * Returns null while there is not enough progress to make an honest guess.
 */
export function useRemainingTime(progress?: number | null): string | null {
  const startedAt = useRef<number | null>(null);
  const [remaining, setRemaining] = useState<string | null>(null);

  useEffect(() => {
    if (progress == null || progress >= 100) {
      startedAt.current = null;
      return;
    }
    if (startedAt.current == null) {
      startedAt.current = Date.now();
    }
    const startedAtMs = startedAt.current;

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAtMs;
      if (elapsed < 1400 || progress < 8) return;

      const seconds = Math.max(
        1,
        Math.round((elapsed / progress) * (100 - progress) / 1000)
      );
      setRemaining(
        seconds < 60
          ? `about ${seconds}s left`
          : `about ${Math.ceil(seconds / 60)} min left`
      );
    }, 700);

    return () => window.clearInterval(timer);
  }, [progress]);

  if (progress == null || progress >= 100) return null;
  return remaining;
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Accepted formats                                                           */
/* ────────────────────────────────────────────────────────────────────────── */

export interface UploadFormat {
  label: string;
  kind?: "document" | "photo";
}

export interface UploadFormatChipsProps {
  formats: UploadFormat[];
  className?: string;
}

export function UploadFormatChips({ formats, className }: UploadFormatChipsProps) {
  return (
    <ul
      aria-label="Accepted file types"
      className={cn("flex flex-wrap items-center justify-start gap-2", className)}
    >
      {formats.map((format) => {
        const isPhoto = format.kind === "photo";
        return (
          <li
            key={format.label}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-card px-2.5 py-1.5 shadow-2xs"
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-5 items-center justify-center rounded-[5px]",
                isPhoto
                  ? "bg-accent-tint text-accent"
                  : "bg-primary-tint text-primary"
              )}
            >
              {isPhoto ? (
                <Camera className="size-3" />
              ) : (
                <FileText className="size-3" />
              )}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-foreground/75">
              {format.label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Drop zone                                                                  */
/* ────────────────────────────────────────────────────────────────────────── */

export interface UploadDropZoneProps {
  title: string;
  hint: string;
  selectLabel?: string;
  cameraLabel?: string;
  icon?: React.ReactNode;
  onSelect: () => void;
  onCamera?: () => void;
  onDropFile?: (file: File) => void;
  disabled?: boolean;
  className?: string;
}

export function UploadDropZone({
  title,
  hint,
  selectLabel = "Select file",
  cameraLabel,
  icon,
  onSelect,
  onCamera,
  onDropFile,
  disabled = false,
  className,
}: UploadDropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setIsDragOver(true);
      }}
      onDragLeave={(event) => {
        event.preventDefault();
        setIsDragOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragOver(false);
        if (disabled) return;
        const file = event.dataTransfer.files?.[0];
        if (file) onDropFile?.(file);
      }}
      className={cn(
        "rounded-2xl border-2 border-dashed px-6 py-4 text-center transition-colors duration-200",
        isDragOver
          ? "border-primary bg-primary-tint/80"
          : "border-primary/25 bg-primary-tint/40",
        disabled && "opacity-60",
        className
      )}
    >
      <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-xl border border-primary/15 bg-card text-primary shadow-2xs">
        {icon ?? <Upload className="size-[18px]" aria-hidden="true" />}
      </div>

      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="mx-auto mt-1 max-w-[22rem] text-[11px] leading-relaxed text-muted-foreground">
        {hint}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <Button
          type="button"
          onClick={onSelect}
          disabled={disabled}
          icon={Upload}
          iconPlacement="left"
        >
          {selectLabel}
        </Button>

        {onCamera && (
          <Button
            variant="outline"
            type="button"
            effect="expandIcon"
            onClick={onCamera}
            disabled={disabled}
            icon={Camera}
            iconPlacement="left"
          >
            {cameraLabel}
          </Button>
        )}
      </div>

    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Progress                                                                   */
/* ────────────────────────────────────────────────────────────────────────── */

export interface UploadProgressBarProps {
  value: number;
  label?: string;
  showEstimate?: boolean;
  className?: string;
}

export function UploadProgressBar({
  value,
  label,
  showEstimate = true,
  className,
}: UploadProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  const estimate = useRemainingTime(showEstimate ? clamped : null);

  return (
    <div className={cn("w-full space-y-1.5", className)}>
      {(label || estimate) && (
        <div className="flex items-center justify-between gap-3 text-[11px] font-medium">
          {label && <span className="text-foreground/75">{label}</span>}
          {estimate && (
            <span className="tabular-nums text-muted-foreground">{estimate}</span>
          )}
        </div>
      )}
      <div className="flex items-center gap-2.5">
        <div
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={label || "Upload progress"}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-border/70"
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-300 ease-out"
            style={{ width: `${clamped}%` }}
          />
        </div>
        <span className="w-8 shrink-0 text-end text-[11px] font-semibold tabular-nums text-muted-foreground">
          {clamped}%
        </span>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Uploaded / processing file row                                             */
/* ────────────────────────────────────────────────────────────────────────── */

export interface UploadFileCardProps {
  fileName: string;
  meta?: string;
  state?: "processing" | "ready" | "error";
  progress?: number | null;
  progressLabel?: string;
  thumbnailUrl?: string | null;
  onCancel?: () => void;
  onRemove?: () => void;
  onReplace?: () => void;
  className?: string;
}

export function UploadFileCard({
  fileName,
  meta,
  state = "ready",
  progress = null,
  progressLabel,
  thumbnailUrl,
  onCancel,
  onRemove,
  onReplace,
  className,
}: UploadFileCardProps) {
  const isProcessing = state === "processing";
  const isError = state === "error";

  return (
    <div
      className={cn(
        "rounded-xl border bg-card p-3 shadow-2xs",
        isError ? "border-rose-300/80" : "border-border",
        className
      )}
    >
      <div className="flex items-center gap-3">
        <div className="relative shrink-0">
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt=""
              className="size-10 rounded-lg border border-border object-cover"
            />
          ) : (
            <span
              className={cn(
                "flex size-10 items-center justify-center rounded-lg border",
                isError
                  ? "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                  : "border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
              )}
            >
              <FileText className="size-5" aria-hidden="true" />
            </span>
          )}
          {isProcessing && (
            <span className="absolute -bottom-1 -end-1 flex size-4 items-center justify-center rounded-full border border-border bg-card">
              <Loader2 className="size-2.5 animate-spin text-primary" aria-hidden="true" />
            </span>
          )}
          {state === "ready" && (
            <span className="absolute -bottom-1 -end-1 flex size-4 items-center justify-center rounded-full border border-border bg-card text-emerald-600">
              <Check className="size-2.5" aria-hidden="true" />
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-foreground">{fileName}</p>
          {meta && (
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{meta}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {onReplace && (
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={onReplace}
              className="h-8 px-2 text-[11px] font-semibold text-primary hover:bg-primary-tint/60"
            >
              Replace
            </Button>
          )}
          {onCancel && (
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              onClick={onCancel}
              aria-label="Stop this upload"
              className="size-8 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
          {onRemove && (
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              onClick={onRemove}
              aria-label="Remove this file"
              className="size-8 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {typeof progress === "number" && (
        <div className="mt-3">
          <UploadProgressBar value={progress} label={progressLabel} />
        </div>
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Step checklist (what is happening right now)                               */
/* ────────────────────────────────────────────────────────────────────────── */

export type UploadChecklistStep = "upload" | "scan" | "read";

const CHECKLIST: { key: UploadChecklistStep; label: string }[] = [
  { key: "upload", label: "Uploading your file" },
  { key: "scan", label: "Checking it for safety" },
  { key: "read", label: "Reading the dates" },
];

export interface UploadChecklistProps {
  current: UploadChecklistStep;
  className?: string;
}

export function UploadChecklist({ current, className }: UploadChecklistProps) {
  const activeIndex = CHECKLIST.findIndex((step) => step.key === current);

  return (
    <ul
      aria-live="polite"
      className={cn("space-y-1.5 text-[11px] font-medium", className)}
    >
      {CHECKLIST.map((step, index) => {
        const isDone = index < activeIndex;
        const isActive = index === activeIndex;

        return (
          <li
            key={step.key}
            className={cn(
              "flex items-center gap-2",
              isDone || isActive ? "text-foreground/85" : "text-muted-foreground/70"
            )}
          >
            <span
              className={cn(
                "flex size-4 items-center justify-center rounded-full border",
                isDone
                  ? "border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
                  : isActive
                    ? "border-primary/30 bg-primary-tint/70 text-primary"
                    : "border-border bg-card text-transparent"
              )}
              aria-hidden="true"
            >
              {isDone ? (
                <Check className="size-2.5" />
              ) : isActive ? (
                <Loader2 className="size-2.5 animate-spin" />
              ) : (
                <span className="size-1 rounded-full bg-current" />
              )}
            </span>
            <span>{step.label}</span>
            {isDone && <span className="sr-only">done</span>}
          </li>
        );
      })}
    </ul>
  );
}
