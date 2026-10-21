import React from "react";
import Link from "next/link";
import { Flag, CheckCircle2, ChevronRight, MoreVertical, Edit2, Copy, Trash2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Amount } from "@/components/oms/budget/Amount";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface LineCardProps {
  title?: string;
  designationName?: string;
  subtitle?: string;
  amount?: number; // minor units
  isOverBudget?: boolean;
  completeness?: string; // e.g. "2 of 2 positions filled"
  statusNode?: React.ReactNode;
  sentBackReason?: string;
  amendmentHref?: string;
  isLocked?: boolean;
  
  // Aliases for compatibility
  lineNo?: string | number;
  deploymentName?: string;
  gradeCode?: string;
  numberOfPositions?: number;
  estimate?: number;
  periodLabel?: string;
  isComplete?: boolean;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onRemove?: () => void;
  over?: boolean;

  onClick?: () => void;
  className?: string;
}

export function LineCard({
  title,
  designationName,
  subtitle,
  amount,
  isOverBudget,
  completeness,
  statusNode,
  sentBackReason,
  amendmentHref,
  isLocked = false,
  
  lineNo,
  deploymentName,
  gradeCode,
  numberOfPositions,
  estimate,
  periodLabel,
  isComplete,
  onEdit,
  onDuplicate,
  onRemove,
  over,

  onClick,
  className
}: LineCardProps) {
  const actualTitle = title || designationName || "Needs details";
  const actualSubtitle = subtitle || `${deploymentName || ''} · ${gradeCode || ''} · ${numberOfPositions || 0} position${numberOfPositions === 1 ? '' : 's'}`;
  const actualAmount = amount !== undefined ? amount : (estimate || 0);
  const actualOverBudget = isOverBudget !== undefined ? isOverBudget : !!over;
  
  // Resolve completeness
  let completenessNode = null;
  if (completeness) {
    completenessNode = (
      <div className="flex items-center gap-1 text-text-muted">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>{completeness}</span>
      </div>
    );
  } else if (isComplete === true) {
    completenessNode = (
      <div className="flex items-center gap-1 text-success text-caption">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>Complete</span>
      </div>
    );
  } else if (isComplete === false) {
    completenessNode = (
      <div className="flex items-center gap-1 text-warning text-caption">
        <AlertCircle className="w-3.5 h-3.5" />
        <span>Needs details</span>
      </div>
    );
  }
  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      } : undefined}
      className={cn(
        "w-full flex items-center justify-between p-4 bg-surface border border-border rounded-lg text-left transition-colors min-h-[72px]",
        onClick ? "hover:bg-surface-2 cursor-pointer focus-visible:ring-1 focus-visible:ring-primary" : "cursor-default",
        className
      )}
    >
      <div className="flex flex-col gap-1 flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-text-primary text-body truncate">{actualTitle}</span>
          {statusNode}
        </div>
        
        <div className="flex items-center gap-3 text-caption text-text-secondary mt-1 flex-wrap">
          <span className="truncate">{actualSubtitle}</span>
          {completenessNode}
          {amendmentHref && (
            <span onClick={(e) => e.stopPropagation()}>
              <Link 
                href={amendmentHref} 
                className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
              >
                Open amendment →
              </Link>
            </span>
          )}
        </div>

        {sentBackReason && (
          <div className="mt-2 p-2 rounded bg-warning/10 border border-warning/20 text-xs text-warning-strong">
            <span className="font-semibold">Reason for return: </span>{sentBackReason}
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-4 shrink-0 pl-4">
        <div className="flex flex-col items-end gap-1">
          <Amount value={actualAmount} className="font-medium text-text-primary text-body" />
          {actualOverBudget && (
            <div className="flex items-center gap-1 text-warning text-caption">
              <Flag className="w-3 h-3" />
              <span>Over budget</span>
            </div>
          )}
        </div>
        
        {onClick && (
          <ChevronRight className="w-5 h-5 text-text-muted shrink-0" />
        )}
        
        {!isLocked && (onEdit || onDuplicate || onRemove) && (
          <div onClick={(e) => e.stopPropagation()}>
            <DropdownMenu>
              <DropdownMenuTrigger className="p-1 rounded hover:bg-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary">
                <MoreVertical className="w-4 h-4 text-text-muted" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                {onEdit && (
                  <DropdownMenuItem onClick={onEdit}>
                    <Edit2 className="w-4 h-4 mr-2" />
                    Edit
                  </DropdownMenuItem>
                )}
                {onDuplicate && (
                  <DropdownMenuItem onClick={onDuplicate}>
                    <Copy className="w-4 h-4 mr-2" />
                    Duplicate
                  </DropdownMenuItem>
                )}
                {onRemove && (
                  <DropdownMenuItem onClick={onRemove} className="text-danger focus:text-danger">
                    <Trash2 className="w-4 h-4 mr-2" />
                    Remove
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
    </div>
  );
}
