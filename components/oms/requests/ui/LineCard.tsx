"use client";

import * as React from "react";
import {
  MoreVertical,
  Edit2,
  Copy,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Users,
  Calendar,
  Briefcase,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Amount } from "@/components/budget/Amount";
import { FlagBadge } from "./FlagBadge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface LineCardProps {
  lineNo: number | string;
  deploymentName: string;
  gradeCode?: string;
  numberOfPositions: number;
  periodLabel?: string;
  estimate: number; // in fils
  over?: boolean;
  overBy?: number; // in fils
  isComplete?: boolean;
  onClick?: () => void;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onRemove?: () => void;
  className?: string;
}

/**
 * LineCard — Compact face for an individual requisition line item in the Builder grid.
 * Hard rule (§2.2, §3.3):
 * - Displays deployment, grade, headcount, period, exact amount, and completeness status.
 * - Displays FlagBadge if over budget.
 * - Action menu: Edit, Duplicate, Remove.
 */
export function LineCard({
  lineNo,
  deploymentName,
  gradeCode,
  numberOfPositions,
  periodLabel,
  estimate,
  over = false,
  overBy = 0,
  isComplete = true,
  onClick,
  onEdit,
  onDuplicate,
  onRemove,
  className,
}: LineCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "group relative flex flex-col justify-between p-4 rounded-lg border transition-all text-left",
        "bg-surface border-border min-h-[160px] cursor-pointer select-none",
        "hover:border-primary/50 hover:bg-surface-2 shadow-2xs",
        // Focus state without outline ring: border color & background change (§3.12)
        "focus-visible:outline-none focus-visible:border-primary focus-visible:bg-primary-tint/20",
        over && "border-warning/40 bg-warning/5",
        className
      )}
    >
      {/* Top Header: Line No, Deployment & Menu */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="size-6 rounded-sm bg-primary/10 text-primary font-bold text-xs flex items-center justify-center border border-primary/20">
            {lineNo}
          </span>
          <span className="font-bold text-sm text-text-primary">
            {deploymentName || "Deployment —"}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {/* Completeness Badge */}
          {isComplete ? (
            <span
              className="size-5 rounded-full bg-success/15 text-success flex items-center justify-center"
              title="Line details complete"
            >
              <CheckCircle2 className="size-3.5 stroke-[2.5]" aria-hidden="true" />
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-warning bg-warning/15 px-1.5 py-0.5 rounded-xs border border-warning/30">
              <AlertCircle className="size-3 text-warning shrink-0" aria-hidden="true" />
              Needs details
            </span>
          )}

          {/* Action Menu */}
          {(onEdit || onDuplicate || onRemove) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  onClick={(e) => e.stopPropagation()}
                  className="size-7 rounded-sm flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors focus-visible:outline-none focus-visible:border-primary"
                  aria-label="Line options menu"
                >
                  <MoreVertical className="size-4" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="text-xs bg-surface border-border">
                {onEdit && (
                  <DropdownMenuItem onClick={onEdit} className="cursor-pointer gap-2">
                    <Edit2 className="size-3.5" aria-hidden="true" />
                    <span>Edit line</span>
                  </DropdownMenuItem>
                )}
                {onDuplicate && (
                  <DropdownMenuItem onClick={onDuplicate} className="cursor-pointer gap-2">
                    <Copy className="size-3.5" aria-hidden="true" />
                    <span>Duplicate line</span>
                  </DropdownMenuItem>
                )}
                {onRemove && (
                  <DropdownMenuItem onClick={onRemove} className="cursor-pointer gap-2 text-danger focus:text-danger">
                    <Trash2 className="size-3.5 text-danger" aria-hidden="true" />
                    <span>Remove line</span>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Middle Specs: Grade, Headcount, Period */}
      <div className="my-2.5 flex flex-col gap-1.5 text-xs text-text-secondary">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <Briefcase className="size-3 text-text-muted" aria-hidden="true" />
            <span className="font-semibold text-text-primary">
              {gradeCode ? `Grade ${gradeCode}` : "Grade —"}
            </span>
          </span>

          <span className="inline-flex items-center gap-1">
            <Users className="size-3 text-text-muted" aria-hidden="true" />
            <span>
              {numberOfPositions} {numberOfPositions === 1 ? "pos" : "pos"}
            </span>
          </span>
        </div>

        {periodLabel && (
          <div className="flex items-center gap-1 text-[11.5px] text-text-muted">
            <Calendar className="size-3 text-text-muted" aria-hidden="true" />
            <span>{periodLabel}</span>
          </div>
        )}
      </div>

      {/* Bottom Commercials & Overrun Flag */}
      <div className="flex items-center justify-between pt-2 border-t border-border/60">
        <Amount
          value={estimate}
          variant="table"
          size="sm"
          showCurrency={true}
          className="font-bold text-text-primary text-sm"
        />

        {over && <FlagBadge size="sm" overBy={overBy} />}
      </div>
    </div>
  );
}

export interface AddLineCardProps {
  onClick: () => void;
  className?: string;
}

/**
 * AddLineCard — Dashed call-to-action card in the lines grid.
 */
export function AddLineCard({ onClick, className }: AddLineCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex flex-col items-center justify-center p-6 rounded-lg border-2 border-dashed border-border transition-all",
        "bg-surface/50 hover:bg-surface-2 hover:border-primary/60 min-h-[160px] cursor-pointer text-center",
        // Focus state without outline ring: border color & background change (§3.12)
        "focus-visible:outline-none focus-visible:border-primary focus-visible:bg-primary-tint/20",
        className
      )}
    >
      <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform mb-2">
        <span className="text-xl font-bold leading-none">＋</span>
      </div>
      <span className="text-sm font-semibold text-text-primary group-hover:text-primary transition-colors">
        Add a line
      </span>
      <span className="text-xs text-text-muted mt-0.5">
        Specify deployment, grade & commercials
      </span>
    </button>
  );
}
