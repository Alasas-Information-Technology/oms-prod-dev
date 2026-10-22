"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FileEdit,
  Play,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  XCircle,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NextActionDto } from "@/lib/approval/types";
import { cn } from "@/lib/utils";

interface NextActionButtonProps {
  action?: NextActionDto | null;
  className?: string;
  size?: "default" | "sm" | "lg" | "icon";
  showHint?: boolean;
  onClick?: () => void;
}

export function NextActionButton({
  action,
  className,
  size = "default",
  showHint = false,
  onClick,
}: NextActionButtonProps) {
  const router = useRouter();

  if (!action) {
    return null;
  }

  const getIcon = () => {
    switch (action.code) {
      case "REVIEW_AND_APPROVE":
        return <ShieldCheck className="h-4 w-4 shrink-0" />;
      case "REVISE_AND_RESUBMIT":
        return <RotateCcw className="h-4 w-4 shrink-0" />;
      case "CONTINUE_DRAFT":
        return <FileEdit className="h-4 w-4 shrink-0" />;
      case "TRACK_APPROVAL":
        return <Clock className="h-4 w-4 shrink-0" />;
      case "VIEW_OUTCOME":
        return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />;
      case "VIEW_DECISION":
        return <XCircle className="h-4 w-4 shrink-0 text-rose-500" />;
      case "VIEW":
      default:
        return <Eye className="h-4 w-4 shrink-0" />;
    }
  };

  const getVariant = () => {
    switch (action.tone) {
      case "primary":
        return "default";
      case "secondary":
        return "outline";
      case "neutral":
      default:
        return "secondary";
    }
  };

  const getToneClasses = () => {
    switch (action.tone) {
      case "primary":
        return "bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs font-semibold";
      case "secondary":
        return "bg-card border-border hover:bg-accent text-foreground font-medium";
      case "neutral":
      default:
        return "bg-muted/50 border-border/60 hover:bg-muted text-muted-foreground hover:text-foreground font-medium";
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (onClick) {
      onClick();
    }
    if (action.href) {
      // Allow default Link behavior if not intercepted
      if (!onClick) {
        router.push(action.href);
      }
    }
  };

  const innerContent = (
    <>
      {getIcon()}
      <span className="truncate">{action.label}</span>
      {action.actingFor && (
        <span className="inline-flex items-center gap-1 text-[10px] font-normal px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20">
          <UserCheck className="h-3 w-3" />
          <span>Acting for {action.actingFor.name}</span>
        </span>
      )}
      <ChevronRight className="h-3.5 w-3.5 opacity-60 ml-auto shrink-0" />
    </>
  );

  const buttonClasses = cn(
    "h-11 min-h-[44px] px-4 gap-2 text-xs transition-all select-none cursor-pointer inline-flex items-center justify-center",
    getToneClasses(),
    className,
  );

  if (action.href && !onClick) {
    return (
      <div className="flex flex-col gap-0.5">
        <Button
          asChild
          variant={getVariant()}
          size={size}
          className={buttonClasses}
          title={action.waitingOn || action.stageLabel || action.label}
        >
          <Link href={action.href}>
            {innerContent}
          </Link>
        </Button>
        {showHint && (action.waitingOn || action.stageLabel) && (
          <span className="text-[11px] text-muted-foreground px-1 truncate max-w-[240px]">
            {action.waitingOn ? `Waiting on ${action.waitingOn}` : action.stageLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-0.5">
      <Button
        variant={getVariant()}
        size={size}
        onClick={handleClick}
        className={buttonClasses}
        title={action.waitingOn || action.stageLabel || action.label}
      >
        {innerContent}
      </Button>
      {showHint && (action.waitingOn || action.stageLabel) && (
        <span className="text-[11px] text-muted-foreground px-1 truncate max-w-[240px]">
          {action.waitingOn ? `Waiting on ${action.waitingOn}` : action.stageLabel}
        </span>
      )}
    </div>
  );
}
