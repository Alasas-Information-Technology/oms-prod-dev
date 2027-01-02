"use client";

import * as React from "react";
import { Icon } from "@iconify/react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OrgTypeIcon } from "@/components/organization/OrgTypeIcon";
import { useOrganizationDirectory } from "./useOrganizationDirectory";
import { useOrgUnitTypes } from "@/hooks/useOrganization";
import { usePermission } from "@/hooks/usePermission";
import { ORG_PERMISSIONS, type OrgUnitSummaryDto } from "@/lib/types/organization.types";
import { cn } from "@/lib/utils";

interface OrgGroupedViewProps {
  selectedUnitId?: string | null;
  onOpenDetails: (unit: OrgUnitSummaryDto) => void;
  onMoveUnit: (unit: OrgUnitSummaryDto) => void;
  onArchiveUnit: (unit: OrgUnitSummaryDto) => void;
  onDeleteUnit: (unit: OrgUnitSummaryDto) => void;
  initialTypeFilter?: string | null;
}

const rowsPerGroup = 25;

const filters = [
  { value: "all", label: "All units" },
  { value: "no-head", label: "No head assigned" },
  { value: "archived", label: "Archived" },
  { value: "added-this-year", label: "Added this year" },
] as const;

export function OrgGroupedView({
  selectedUnitId,
  onOpenDetails,
  onMoveUnit,
  onArchiveUnit,
  onDeleteUnit,
  initialTypeFilter,
}: OrgGroupedViewProps) {
  const { can } = usePermission();
  const [type, setType] = React.useState(initialTypeFilter ?? "all");
  const [preset, setPreset] = React.useState<(typeof filters)[number]["value"]>("all");
  const [search, setSearch] = React.useState("");
  const [groupLimits, setGroupLimits] = React.useState<Record<string, number>>({});
  const [closedGroups, setClosedGroups] = React.useState<Set<string>>(new Set());
  const query = useOrganizationDirectory();
  const { data: apiTypes } = useOrgUnitTypes();
  const unitTypes = new Map(
    (apiTypes && apiTypes.length > 0
      ? apiTypes
      : (query.data ?? []).flatMap((unit) => {
          const unitType = unit.type ?? unit.orgUnitType;
          return unitType ? [unitType] : [];
        })
    ).map((unitType) => [String(unitType.orgUnitTypeId), unitType] as const),
  );
  const availableTypes = [...unitTypes.values()].sort(
    (a, b) => (a.canonicalLevel ?? 99) - (b.canonicalLevel ?? 99) || a.name.localeCompare(b.name),
  );

  React.useEffect(() => setType(initialTypeFilter ?? "all"), [initialTypeFilter]);
  const matchedByCode = availableTypes.find((item) => item.code.toUpperCase() === type.toUpperCase());
  const selectedType = unitTypes.has(type) || !matchedByCode ? type : String(matchedByCode.orgUnitTypeId);

  const needle = search.trim().toLocaleLowerCase();
  const year = new Date().getFullYear();
  const groups = new Map<string, { name: string; code?: string; units: OrgUnitSummaryDto[] }>();

  for (const unit of query.data ?? []) {
    const unitType = unit.type ?? unit.orgUnitType;
    const typeId = String(unit.orgUnitTypeId ?? unitType?.orgUnitTypeId ?? "unknown");
    if (selectedType !== "all" && selectedType !== typeId) continue;

    const head = unit.head?.displayName || unit.head?.userDisplayName;
    if (preset === "no-head" && head) continue;
    if (preset === "archived" && unit.isActive) continue;
    if (preset === "added-this-year" && new Date(unit.createdAt ?? unit.effectiveFrom).getFullYear() !== year) continue;
    if (needle && ![unit.name, unit.nameAr, unit.code, head, unit.parentName].some((value) => value?.toLocaleLowerCase().includes(needle))) continue;

    const group = groups.get(typeId) ?? {
      name: unitType?.name ?? "Other units",
      code: unitType?.code,
      units: [],
    };
    group.units.push(unit);
    groups.set(typeId, group);
  }

  const hasCreationDates = query.data?.some((unit) => unit.createdAt || unit.effectiveFrom);
  const count = [...groups.values()].reduce((total, group) => total + group.units.length, 0);
  const canMove = can(ORG_PERMISSIONS.MOVE);
  const canDelete = can(ORG_PERMISSIONS.DELETE);
  const canChangeStatus = can(ORG_PERMISSIONS.UPDATE);

  return (
    <section aria-label="Organization directory" className="min-w-0 space-y-4">
      <div role="group" aria-label="Filter by unit status or leadership" className="flex flex-wrap items-center gap-2 border-b border-border pb-1">
        {filters.map(({ value, label }) => (
          <Button key={value} variant="ghost" aria-pressed={preset === value} onClick={() => setPreset(value)} className="min-h-10 rounded-none border-b-2 border-transparent px-3 text-xs font-semibold text-muted-foreground aria-pressed:border-primary aria-pressed:bg-primary/5 aria-pressed:text-primary">
            {label}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-2.5">
        <div className="w-full sm:w-72">
          <Input inputSize="md" aria-label="Search organization directory" placeholder="Search units, codes, or leaders"
            value={search} onChange={(event) => setSearch(event.target.value)}
            startIcon={<Icon icon="solar:magnifier-linear" aria-hidden="true" className="size-4" />} />
        </div>
        <Select value={selectedType} onValueChange={setType}>
          <SelectTrigger aria-label="Unit type" className="w-auto min-w-36 bg-card"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All unit types</SelectItem>
            {availableTypes.map((item) => <SelectItem key={item.orgUnitTypeId} value={String(item.orgUnitTypeId)}>{item.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {(search || type !== "all" || preset !== "all") && (
          <Button variant="ghost" size="sm" onClick={() => {
            setSearch("");
            setType("all");
            setPreset("all");
          }}>Reset filters</Button>
        )}
      </div>

      {query.isPending ? (
        <div aria-label="Loading organization directory" className="space-y-3">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : query.isError && !query.data ? (
        <div role="alert" className="space-y-3 rounded-xl border border-border bg-card p-6">
          <p className="text-sm">Unable to load the organization directory.</p>
          <Button variant="outline" size="sm" onClick={() => query.refetch()}>Retry</Button>
        </div>
      ) : (
        <>
          <p role="status" className="text-xs text-muted-foreground">{count} {count === 1 ? "unit" : "units"}</p>
          {count === 0 && (
            <div className="rounded-xl border border-border bg-card px-6 py-12 text-center">
              <h2 className="font-semibold">No units found</h2>
              <p className="mt-1 text-sm text-muted-foreground">{preset === "added-this-year" && !hasCreationDates ? "Creation dates are unavailable for this directory." : "Try a different search or filter."}</p>
            </div>
          )}
          {[...groups].map(([id, group]) => {
            const isOpen = !closedGroups.has(id);
            const visibleLimit = groupLimits[id] ?? rowsPerGroup;
            return (
              <section key={id} aria-labelledby={`org-group-${id}`} className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
                <h2 id={`org-group-${id}`} className="bg-muted/45 px-2 py-1">
                  <Button variant="ghost" aria-expanded={isOpen} aria-controls={`org-rows-${id}`}
                    className="w-full justify-start gap-2 px-2 text-sm font-semibold"
                    onClick={() => setClosedGroups((current) => {
                      const next = new Set(current);
                      if (next.has(id)) next.delete(id);
                      else next.add(id);
                      return next;
                    })}>
                    <Icon icon="solar:alt-arrow-down-linear" aria-hidden="true" className={cn("size-4 motion-safe:transition-transform", !isOpen && "-rotate-90")} />
                    <OrgTypeIcon type={group.code ?? "DEPARTMENT"} size="xs" />
                    <span className="min-w-0 truncate">{group.name}</span>
                    <Badge tone="neutral" className="ml-auto rounded-full tabular-nums">{group.units.length}</Badge>
                  </Button>
                </h2>
                <ul id={`org-rows-${id}`} hidden={!isOpen} className="divide-y divide-border border-t border-border">
                  {isOpen && group.units.slice(0, visibleLimit).map((unit) => {
                    const head = unit.head?.displayName || unit.head?.userDisplayName;
                    const childCount = unit.childCount;
                    return (
                      <li key={unit.orgUnitId} className={cn("grid gap-3 px-4 py-3 transition-colors hover:bg-muted/35 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-center", selectedUnitId === unit.orgUnitId && "bg-primary/5")}>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span className="break-all font-medium">{unit.code}</span>
                            <Badge tone={unit.isActive ? "success" : "neutral"} className="rounded-full">{unit.isActive ? "Active" : "Archived"}</Badge>
                          </div>
                          <Button variant="link" onClick={() => onOpenDetails(unit)} className="mt-1 h-auto max-w-full justify-start whitespace-normal p-0 text-left text-base font-semibold leading-snug text-foreground">
                            <span className="break-words [overflow-wrap:anywhere]">{unit.name}</span>
                          </Button>
                          {unit.nameAr && <p lang="ar" dir="rtl" className="mt-0.5 w-fit max-w-full break-words text-xs text-muted-foreground">{unit.nameAr}</p>}
                        </div>
                        <dl className="grid min-w-0 gap-1 text-xs text-muted-foreground">
                          <div><dt className="inline">Part of </dt><dd className="inline break-words font-medium text-foreground">{unit.parentName || (unit.parentOrgUnitId ? "Parent outside your view" : "Top level")}</dd></div>
                          <div><dt className="sr-only">Head of unit</dt><dd className={cn("break-words", head ? "text-foreground" : "text-amber-700 dark:text-amber-300")}>{head || "No head assigned"}</dd></div>
                          {typeof childCount === "number" && <div><dt className="sr-only">Direct reports</dt><dd>{childCount} {childCount === 1 ? "subunit" : "subunits"}</dd></div>}
                        </dl>
                        <div className="flex items-center gap-1">
                          <Button variant="outline" size="sm" className="text-xs" onClick={() => onOpenDetails(unit)}>
                            View details <Icon icon="solar:arrow-right-up-linear" aria-hidden="true" className="size-3.5" />
                          </Button>
                          {(canMove || canChangeStatus || canDelete) && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" aria-label={`Actions for ${unit.name}`} className="size-8">
                                  <Icon icon="solar:menu-dots-linear" aria-hidden="true" className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {canMove && <DropdownMenuItem onSelect={() => onMoveUnit(unit)}>Move unit</DropdownMenuItem>}
                                {canChangeStatus && <DropdownMenuItem onSelect={() => onArchiveUnit(unit)}>{unit.isActive ? "Archive unit" : "Reactivate unit"}</DropdownMenuItem>}
                                {canDelete && <DropdownMenuItem variant="destructive" onSelect={() => onDeleteUnit(unit)}>Remove unit</DropdownMenuItem>}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </li>
                    );
                  })}
                  {isOpen && group.units.length > visibleLimit && (
                    <li className="px-4 py-2">
                      <Button variant="ghost" size="sm" onClick={() => setGroupLimits((limits) => ({
                        ...limits,
                        [id]: visibleLimit + rowsPerGroup,
                      }))}>Show more units</Button>
                    </li>
                  )}
                </ul>
              </section>
            );
          })}
        </>
      )}
    </section>
  );
}
