"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { usePageBar } from "./page-bar-context";
import { Breadcrumb, BreadcrumbItemData } from "@/components/shared/Breadcrumb";
import { INTAKE_TERMS } from "@/lib/intake/labels";

const ROUTE_NAME_MAP: Record<string, string> = {
  app: "Home",
  administration: "Administration",
  "master-data": "Master data",
  organization: "Organization",
  "business-units": "Business units",
  departments: "Departments",
  sections: "Sections",
  "security-dashboard": "Security dashboard",
  security: "Security",
  budget: "Budget",
  "control-center": "Budget Control Center",
  dashboard: "Dashboard",
  "dept-budget": "Department budget",
  "vendor-allocations": "Vendor allocations",
  requests: "Requisitions",
  mine: "My Requests",
  "hr-review": "HR Review",
  approvals: "Approvals",
  procurement: "Procurement",
  vendors: "Vendors",
  candidates: "Candidates",
  onboarding: "Onboarding",
  workforce: "Workforce",
  intake: "Employee data collection",
  reports: "Reports",
  intake: INTAKE_TERMS.menuTitle,
  rounds: INTAKE_TERMS.Batches,
  profile: "Profile",
  "breadcrumb-demo": "Breadcrumb demo",
  "org-primitives-demo": "Org primitives demo",
};

function formatSegmentLabel(segment: string): string {
  if (ROUTE_NAME_MAP[segment]) {
    return ROUTE_NAME_MAP[segment];
  }
  // Check if GUID
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment)) {
    return "Details";
  }
  return segment
    .split("-")
    .map((word, idx) =>
      idx === 0
        ? word.charAt(0).toUpperCase() + word.slice(1)
        : word.toLowerCase()
    )
    .join(" ");
}

import { cn } from "@/lib/utils";

export function AppBreadcrumb({ className }: { className?: string }) {
  const pathname = usePathname();
  const { customCrumbs } = usePageBar();

  // Compute crumbs from route unless overridden by customCrumbs
  const items: BreadcrumbItemData[] = React.useMemo(() => {
    if (customCrumbs && customCrumbs.length > 0) {
      return customCrumbs.map((c, i) => ({
        ...c,
        href: c.label === "Administration" ? undefined : c.href,
        isCurrent: c.isCurrent ?? i === customCrumbs.length - 1,
      }));
    }

    if (!pathname || pathname === "/" || pathname === "/app") {
      return [{ label: "Dashboard", isCurrent: true }];
    }

    const segments = pathname.split("/").filter(Boolean);
    // Drop leading 'app' segment as per spec (start at first real section)
    const effectiveSegments = segments[0] === "app" ? segments.slice(1) : segments;

    if (effectiveSegments.length === 0) {
      return [{ label: "Dashboard", isCurrent: true }];
    }

    return effectiveSegments.map((seg, idx) => {
      const isLast = idx === effectiveSegments.length - 1;
      const href = `/app/${effectiveSegments.slice(0, idx + 1).join("/")}`;
      return {
        label: formatSegmentLabel(seg),
        href: isLast || seg === "administration" ? undefined : href,
        isCurrent: isLast,
      };
    });
  }, [pathname, customCrumbs]);

  return (
    <div className={cn("min-w-0 overflow-hidden flex items-center", className)}>
      <Breadcrumb items={items} maxDirectVisible={3} maxCharLength={26} />
    </div>
  );
}
