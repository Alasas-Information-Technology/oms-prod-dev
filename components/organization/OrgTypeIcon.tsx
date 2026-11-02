"use client";

import * as React from "react";
import {
  Building2,
  Briefcase,
  Layers,
  Landmark,
  Boxes,
  Crown,
  Award,
  ShieldCheck,
  LucideIcon,
} from "lucide-react";
import { cn } from "@/components/ui/utils";

export type OrgTypeKey =
  | "CHAIR"
  | "CHAIRMAN"
  | "EXEC_CHAIR"
  | "EXECUTIVE_CHAIRMAN"
  | "BU_SECTOR"
  | "SECTOR"
  | "BUSINESS_UNIT"
  | "BU"
  | "DEPARTMENT"
  | "DEP"
  | "DEPT"
  | "SECTION"
  | "SEC"
  | "ORGANIZATION"
  | "ORG"
  | number
  | string;

export interface OrgTypeIconProps extends React.HTMLAttributes<HTMLDivElement> {
  type?: OrgTypeKey;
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

export function getOrgTypeConfig(type?: OrgTypeKey): TypeConfig {
  const normalized = String(type || "DEPARTMENT").toUpperCase().trim();

  // 1. Chairman (Level 1) - Royal Indigo
  if (
    normalized === "CHAIR" ||
    normalized === "CHAIRMAN" ||
    normalized === "F5C44821-2A37-5073-A8E8-A06E268380FA"
  ) {
    return {
      icon: Crown,
      label: "Chairman",
      badgeClass: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
      dotClass: "bg-indigo-500",
      borderAccent: "border-l-indigo-500",
    };
  }

  // 2. Executive Chairman (Level 2) - Royal Purple / Violet
  if (
    normalized === "EXEC_CHAIR" ||
    normalized === "EXECUTIVE_CHAIRMAN" ||
    normalized === "F1B1AD96-5B83-5407-8045-5DDA8549E91D"
  ) {
    return {
      icon: Award,
      label: "Executive Chairman",
      badgeClass: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
      dotClass: "bg-purple-500",
      borderAccent: "border-l-purple-500",
    };
  }

  // 3. BU / Sector (Level 3) - Ocean / Sky Blue
  if (
    normalized === "BU_SECTOR" ||
    normalized === "SECTOR" ||
    normalized === "BU / SECTOR" ||
    normalized === "679A53B9-9B66-5600-AAC7-403C512EC480" ||
    normalized === "2" ||
    normalized === "BUSINESS_UNIT" ||
    normalized === "BU"
  ) {
    return {
      icon: Layers,
      label: "BU / Sector",
      badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
      dotClass: "bg-sky-500",
      borderAccent: "border-l-sky-500",
    };
  }

  // 4. Department (Level 4) - Brand Teal Accent
  if (
    normalized === "DEPARTMENT" ||
    normalized === "DEP" ||
    normalized === "DEPT" ||
    normalized === "A3E08E1C-8CD6-5010-B540-73CE06A726C1" ||
    normalized === "3"
  ) {
    return {
      icon: Building2,
      label: "Department",
      badgeClass: "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30",
      dotClass: "bg-teal-500",
      borderAccent: "border-l-teal-500",
    };
  }

  // 5. Section (Level 5) - Warm Amber
  if (
    normalized === "SECTION" ||
    normalized === "SEC" ||
    normalized === "9FAC1779-8A0B-5CD5-BE18-E4F982C1FD1C" ||
    normalized === "4"
  ) {
    return {
      icon: Boxes,
      label: "Section",
      badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
      dotClass: "bg-amber-500",
      borderAccent: "border-l-amber-500",
    };
  }

  // Fallback Organization / Generic Unit - Slate Neutral
  return {
    icon: Landmark,
    label: "Organization Unit",
    badgeClass: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",
    dotClass: "bg-slate-500",
    borderAccent: "border-l-slate-400",
  };
}

export function OrgTypeIcon({
  type = "DEPARTMENT",
  size = "md",
  showLabel = false,
  className,
  ...props
}: OrgTypeIconProps) {
  const config = getOrgTypeConfig(type);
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
