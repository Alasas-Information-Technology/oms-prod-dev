import React from "react";
import { Flag } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FlagBadgeProps {
  text?: string;
  icon?: React.ReactNode;
  variant?: "warning" | "danger" | "info" | "success";
  size?: string;
  className?: string;
}

export function FlagBadge({ text, icon, variant = "warning", size, className }: FlagBadgeProps) {
  // Never colour only, always icon + short text.
  
  const variantStyles = {
    warning: "bg-warning/10 text-warning border-warning/20",
    danger: "bg-danger/10 text-danger border-danger/20",
    info: "bg-info/10 text-info border-info/20",
    success: "bg-success/10 text-success border-success/20",
  };

  return (
    <div className={cn("inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-caption font-medium", variantStyles[variant], className)}>
      {icon ? icon : <Flag className="w-3.5 h-3.5" />}
      {text && <span>{text}</span>}
    </div>
  );
}
