"use client";

import { ArrowUpRight, ChevronDown, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OrgTypeIcon } from "@/components/organization/OrgTypeIcon";
import { cn } from "@/lib/utils";

interface OrgUnitCardProps {
  code: string;
  name: string;
  nameAr?: string | null;
  typeName: string;
  typeCode: string;
  headName?: string | null;
  costCenterCode?: string | null;
  childCount?: number;
  isExpanded: boolean;
  isSelected: boolean;
  isArchived: boolean;
  onToggleExpand: React.MouseEventHandler<HTMLButtonElement>;
  onOpenDetails: React.MouseEventHandler<HTMLButtonElement>;
}

export function OrgUnitCard({
  code, name, nameAr, typeName, typeCode, headName, costCenterCode, childCount,
  isExpanded, isSelected, isArchived,
  onToggleExpand, onOpenDetails,
}: OrgUnitCardProps) {
  return (
    <article className={cn(
      "group/card flex h-[180px] w-[280px] flex-col rounded-xl border border-border bg-card text-card-foreground shadow-xs",
      "motion-safe:transition-[background-color,border-color,box-shadow] motion-safe:duration-150",
      isSelected
        ? "border-[color:var(--org-chart-highlight)] ring-2 ring-[color:var(--org-chart-highlight)]/45 shadow-[0_0_14px_var(--tw-shadow-color),0_0_28px_var(--tw-shadow-color)] shadow-[color:var(--org-chart-highlight)]/40"
        : "hover:border-primary/45 hover:shadow-sm",
    )}>
      <div className="flex min-h-8 min-w-0 items-center gap-2 rounded-t-xl border-b border-border bg-muted/50 px-3">
        <span title={typeName} className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground">{typeName}</span>
        <Badge tone={isArchived ? "neutral" : "success"} className="shrink-0 rounded-full text-[11px]">{isArchived ? "Archived" : "Active"}</Badge>
      </div>

      <div className="flex min-h-0 flex-1 items-center gap-2.5 px-3 py-1.5">
        <OrgTypeIcon type={typeCode} size="md" className="shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2 text-[11px] font-medium text-muted-foreground">
            <span title={code} className="min-w-0 truncate">{code}</span>
            {costCenterCode && <span title={`Cost center: ${costCenterCode}`} className="ml-auto max-w-[45%] truncate"><span className="sr-only">Cost center </span>{costCenterCode}</span>}
          </div>
          <h3 title={name} className="line-clamp-2 break-words text-sm font-bold leading-4 [overflow-wrap:anywhere]">{name}</h3>
          {nameAr && <p title={nameAr} lang="ar" dir="auto" className="mt-0.5 truncate text-xs text-muted-foreground">{nameAr}</p>}
        </div>
      </div>

      <div className="mx-3 flex min-w-0 items-center gap-1.5 border-t border-border/70 pt-1.5 text-xs">
        <UserRound aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <span title={headName ? `Head of unit: ${headName}` : undefined} className={cn("min-w-0 truncate font-medium", !headName && "text-muted-foreground")}>
          <span className="sr-only">Head of unit. </span>{headName || "No head assigned"}
        </span>
      </div>
      <div className="flex items-center justify-between gap-1 px-2.5 py-1">
        {childCount !== undefined && childCount > 0 ? (
          <Button type="button" size="sm" variant="ghost"
            aria-expanded={isExpanded} aria-label={`${childCount} ${childCount === 1 ? "subunit" : "subunits"} · ${isExpanded ? "Collapse" : "Expand"} ${name}`}
            onClick={onToggleExpand} className="nodrag nopan h-10 gap-1 px-1.5 text-xs text-muted-foreground motion-safe:active:scale-95">
            <ChevronDown aria-hidden="true"
              className={cn("size-3.5 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out", isExpanded && "rotate-180")} />
            {childCount} {childCount === 1 ? "subunit" : "subunits"}
          </Button>
        ) : <span className="px-1.5 text-xs text-muted-foreground">{childCount === 0 ? "No subunits" : ""}</span>}
        <Button type="button" size="sm" variant="ghost" aria-label={`View details for ${name}`}
          onClick={onOpenDetails} className="nodrag nopan h-10 gap-1 px-1.5 text-xs text-foreground hover:bg-primary/10 motion-safe:active:scale-95">
          Details <ArrowUpRight aria-hidden="true" className="size-3.5 motion-safe:transition-transform motion-safe:group-hover/card:-translate-y-0.5" />
        </Button>
      </div>
    </article>
  );
}
