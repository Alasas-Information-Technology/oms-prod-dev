"use client";

import React from "react";
import { AlertCircle, Eye, CheckCircle2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ApprovalSaveBarProps {
  dirtyCount: number;
  currentVersionNo: number;
  isSaving?: boolean;
  onDiscard: () => void;
  onPreview: () => void;
  onPublish: () => void;
}

export function ApprovalSaveBar({
  dirtyCount,
  currentVersionNo,
  isSaving = false,
  onDiscard,
  onPreview,
  onPublish,
}: ApprovalSaveBarProps) {
  if (dirtyCount === 0) return null;

  return (
    <div
      role="region"
      aria-label="Unsaved settings changes bar"
      className="sticky bottom-0 z-40 w-full border-t border-border bg-card/95 backdrop-blur-md px-6 py-4 shadow-xl transition-all duration-200"
    >
      <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4">
        {/* Left: Dirty indicator & explanation */}
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-md bg-warning/15 text-warning shrink-0">
            <AlertCircle className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground text-sm">
                Unsaved modifications
              </span>
              <span className="rounded-full bg-warning/20 px-2 py-0.5 text-xs font-semibold text-warning-dark">
                {dirtyCount} {dirtyCount === 1 ? "field changed" : "fields changed"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Publishing will create <strong>Version {currentVersionNo + 1}</strong>. Running workflows stay on Version {currentVersionNo}.
            </p>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={onDiscard}
            disabled={isSaving}
            className="min-h-[44px] px-4 cursor-pointer text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-4 mr-1.5" />
            Discard changes
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="default"
            onClick={onPreview}
            disabled={isSaving}
            className="min-h-[44px] px-4 cursor-pointer"
          >
            <Eye className="size-4 mr-1.5" />
            Preview route
          </Button>

          <Button
            type="button"
            variant="default"
            size="default"
            onClick={onPublish}
            disabled={isSaving}
            className="min-h-[44px] px-5 font-semibold cursor-pointer bg-primary text-primary-foreground hover:bg-primary-dark"
          >
            <CheckCircle2 className="size-4 mr-1.5" />
            Publish Version {currentVersionNo + 1}
          </Button>
        </div>
      </div>
    </div>
  );
}
