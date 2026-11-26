"use client";

import { Icon } from "@iconify/react";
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
      "motion-safe:transition-[background-color,border-color,box-shadow] motion-safe:duration-150 hover:border-primary/45 hover:shadow-sm",
      isSelected && "border-primary ring-2 ring-primary/20",
    )}>
      <div className="flex min-w-0 items-center gap-2 px-3 pt-3">
        <OrgTypeIcon type={typeCode} size="sm" />
        <span title={typeName} className="min-w-0 flex-1 truncate text-xs font-medium text-muted-foreground">{typeName}</span>
        <Badge tone={isArchived ? "neutral" : "success"} className="rounded-full text-[11px]">{isArchived ? "Archived" : "Active"}</Badge>
      </div>

      <div className="min-h-0 flex-1 px-3 pt-2">
        <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-muted-foreground">
          <span title={code} className="min-w-0 truncate">{code}</span>
          {costCenterCode && <span title={`Cost center: ${costCenterCode}`} className="ml-auto max-w-[45%] truncate"><span className="sr-only">Cost center </span>{costCenterCode}</span>}
        </div>
        <h3 title={name} className="line-clamp-2 break-words text-base font-semibold leading-5 tracking-tight [overflow-wrap:anywhere]">{name}</h3>
        {nameAr && <p title={nameAr} lang="ar" dir="auto" className="mt-0.5 truncate text-xs text-muted-foreground">{nameAr}</p>}
      </div>

      <div className="mx-3 flex min-w-0 items-center gap-1.5 border-t border-border/70 pt-1.5 text-xs">
        <Icon icon="solar:user-linear" aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <span title={headName ? `Head of unit: ${headName}` : undefined} className={cn("truncate font-medium", !headName && "text-muted-foreground")}>
          <span className="sr-only">Head of unit. </span>{headName || "No head assigned"}
        </span>
      </div>
      <div className="flex items-center justify-between gap-1 px-2.5 py-1">
        {childCount !== undefined && childCount > 0 ? (
          <Button type="button" size="sm" variant="ghost"
            aria-expanded={isExpanded} aria-label={`${isExpanded ? "Collapse" : "Expand"} subunits of ${name}`}
            onClick={onToggleExpand} className="nodrag nopan h-7 gap-1 px-1.5 text-xs text-muted-foreground motion-safe:active:scale-95">
            <Icon icon="solar:alt-arrow-down-linear" aria-hidden="true"
              className={cn("size-3.5 motion-safe:transition-transform", isExpanded && "rotate-180")} />
            {childCount} {childCount === 1 ? "subunit" : "subunits"}
          </Button>
        ) : <span className="px-1.5 text-xs text-muted-foreground">{childCount === 0 ? "No subunits" : ""}</span>}
        <Button type="button" size="sm" variant="ghost" aria-label={`View details for ${name}`}
          onClick={onOpenDetails} className="nodrag nopan h-7 gap-1 px-1.5 text-xs text-primary motion-safe:active:scale-95">
          Details <Icon icon="solar:arrow-right-up-linear" aria-hidden="true" className="size-3.5 motion-safe:transition-transform motion-safe:group-hover/card:-translate-y-0.5" />
        </Button>
      </div>
    </article>
  );
}
