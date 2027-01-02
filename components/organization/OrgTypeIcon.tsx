"use client";

import * as React from "react";
import {
  Building2,
  Layers,
  Landmark,
  Boxes,
  Crown,
  Award,
  Briefcase,
  LucideIcon,
} from "lucide-react";
import { cn } from "@/components/ui/utils";

export type OrgTypeKey =
  | "CHAIR"
  | "EXEC_CHAIR"
  | "BU_SECTOR"
  | "VP"
  | "DEPARTMENT"
  | "SECTION"
  | string;

export interface OrgTypeIconProps extends React.HTMLAttributes<HTMLDivElement> {
  type?: OrgTypeKey;
  label?: string;
  size?: "xs" | "sm" | "md" | "lg" | "detail";
  showLabel?: boolean;
  className?: string;
}

export interface TypeConfig {
  icon: LucideIcon;
  label: string;
  badgeClass: string;
  dotClass: string;
  borderAccent: string;
}

const TYPE_CONFIG_BY_CODE: Record<string, TypeConfig> = {
  CHAIR: {
    icon: Crown,
    label: "Chairman",
    badgeClass: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
    dotClass: "bg-indigo-500",
    borderAccent: "border-l-indigo-500",
  },
  EXEC_CHAIR: {
    icon: Award,
    label: "Executive Chairman",
    badgeClass: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
    dotClass: "bg-purple-500",
    borderAccent: "border-l-purple-500",
  },
  BU_SECTOR: {
    icon: Layers,
    label: "BU / Sector",
    badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    dotClass: "bg-sky-500",
    borderAccent: "border-l-sky-500",
  },
  VP: {
    icon: Briefcase,
    label: "VP Office",
    badgeClass: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
    dotClass: "bg-cyan-500",
    borderAccent: "border-l-cyan-500",
  },
  DEPARTMENT: {
    icon: Building2,
    label: "Department",
    badgeClass: "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30",
    dotClass: "bg-teal-500",
    borderAccent: "border-l-teal-500",
  },
  SECTION: {
    icon: Boxes,
    label: "Section",
    badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    dotClass: "bg-amber-500",
    borderAccent: "border-l-amber-500",
  },
};

const DEFAULT_TYPE_CONFIG: TypeConfig = {
  icon: Landmark,
  label: "Organization unit",
  badgeClass: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",
  dotClass: "bg-slate-500",
  borderAccent: "border-l-slate-400",
};

export function getOrgTypeConfig(type?: OrgTypeKey, labelOverride?: string): TypeConfig {
  const normalized = String(type || "").toUpperCase().trim();
  const base = TYPE_CONFIG_BY_CODE[normalized] ?? DEFAULT_TYPE_CONFIG;
  return labelOverride ? { ...base, label: labelOverride } : base;
}

export function OrgTypeIcon({
  type,
  label,
  size = "md",
  showLabel = false,
  className,
  ...props
}: OrgTypeIconProps) {
  const config = getOrgTypeConfig(type, label);
  const Icon = config.icon;

  const sizeClasses = {
    xs: "size-4 p-0.5",
    sm: "size-6 p-1",
    md: "size-8 p-1.5",
    lg: "size-10 p-2",
    detail: "size-12 p-2.5",
  }[size];

  const iconSizes = {
    xs: "size-3",
    sm: "size-4",
    md: "size-5",
    lg: "size-6",
    detail: "size-7",
  }[size];

  return (
    <div
      className={cn("inline-flex items-center gap-2", className)}
      title={config.label}
      {...props}
    >
      <div
        className={cn(
          "rounded-lg border flex items-center justify-center shrink-0 transition-colors shadow-2xs",
          config.badgeClass,
          sizeClasses
        )}
      >
        <Icon className={cn(iconSizes, "shrink-0")} />
      </div>

      {showLabel && (
        <span className="text-xs font-semibold tracking-wide text-foreground">
          {config.label}
        </span>
      )}
    </div>
  );
}
