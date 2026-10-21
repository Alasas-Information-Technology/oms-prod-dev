/**
 * Universal Approval Engine - Subject Type Registry
 *
 * Spec: docs/APPROVAL-ENGINE-DESIGN.md (§13)
 * Maps subjectType code to icon, human-readable label, badge styling, and link builder.
 * Unknown types gracefully fall back to default rendering.
 */

import React from "react";
import {
  FileText,
  Layers,
  FileEdit,
  Briefcase,
  HelpCircle,
  Calendar,
  Building2,
  LucideIcon,
} from "lucide-react";

export interface SubjectTypeConfig {
  code: string;
  label: string;
  Icon: LucideIcon;
  badgeClass: string;
  buildLink?: (id: string, parentId?: string | null) => string;
}

const REGISTRY: Record<string, SubjectTypeConfig> = {
  REQUISITION_LINE: {
    code: "REQUISITION_LINE",
    label: "Requisition Line",
    Icon: Layers,
    badgeClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    buildLink: (id, parentId) =>
      parentId ? `/app/requests/${encodeURIComponent(parentId)}?line=${encodeURIComponent(id)}` : `/app/requests/${encodeURIComponent(id)}`,
  },
  REQUISITION: {
    code: "REQUISITION",
    label: "Requisition",
    Icon: FileText,
    badgeClass: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
    buildLink: (id) => `/app/requests/${encodeURIComponent(id)}`,
  },
  REQUISITION_AMENDMENT: {
    code: "REQUISITION_AMENDMENT",
    label: "Amendment",
    Icon: FileEdit,
    badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    buildLink: (id, parentId) =>
      parentId ? `/app/requests/${encodeURIComponent(parentId)}?amendment=${encodeURIComponent(id)}` : `/app/requests/${encodeURIComponent(id)}`,
  },
  LEAVE_REQUEST: {
    code: "LEAVE_REQUEST",
    label: "Leave Request",
    Icon: Calendar,
    badgeClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    buildLink: (id) => `/app/leave/${encodeURIComponent(id)}`,
  },
  VENDOR_ONBOARDING: {
    code: "VENDOR_ONBOARDING",
    label: "Vendor Onboarding",
    Icon: Building2,
    badgeClass: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
    buildLink: (id) => `/app/vendors/${encodeURIComponent(id)}`,
  },
};

/**
 * Returns configuration for a given subject type code.
 * Falls back dynamically for newly seeded or unknown types.
 */
export function getSubjectTypeConfig(typeCode?: string | null): SubjectTypeConfig {
  if (!typeCode) {
    return {
      code: "UNKNOWN",
      label: "General Item",
      Icon: Briefcase,
      badgeClass: "bg-muted text-muted-foreground border-border",
    };
  }

  const normalized = typeCode.toUpperCase().trim();
  if (REGISTRY[normalized]) {
    return REGISTRY[normalized];
  }

  // Format code (e.g. "SPECIAL_PROJECT" -> "Special Project")
  const formattedLabel = normalized
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");

  return {
    code: normalized,
    label: formattedLabel,
    Icon: HelpCircle,
    badgeClass: "bg-muted text-muted-foreground border-border",
    buildLink: (id) => `/app/requests/${encodeURIComponent(id)}`,
  };
}

/**
 * Register a new subject type dynamically at runtime if needed.
 */
export function registerSubjectType(config: SubjectTypeConfig): void {
  REGISTRY[config.code.toUpperCase().trim()] = config;
}

export function getAllSubjectTypeConfigs(): SubjectTypeConfig[] {
  return Object.values(REGISTRY);
}
