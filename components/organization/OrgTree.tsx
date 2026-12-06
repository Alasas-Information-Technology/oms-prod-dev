"use client";

import * as React from "react";
import {
  ChevronDown,
  MoreVertical,
  Plus,
  ArrowRightLeft,
  Trash2,
  Power,
  Search,
  X,
  Lock,
  RefreshCw,
  Eye,
} from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusBadge, OMSStatus } from "@/components/shared/StatusBadge";
import { OrgTypeIcon, UnitPath } from "@/components/organization";
import { indexUnitChildren, useOrganizationDirectory } from "./useOrganizationDirectory";
import { usePermission } from "@/hooks/usePermission";
import {
  OrgUnitEntity,
  OrgUnitSummaryDto,
  ORG_PERMISSIONS,
} from "@/lib/types/organization.types";

const SESSION_STORAGE_EXPANDED_KEY = "diez_oms_org_tree_expanded_ids_v1";

export interface OrgTreeProps {
  selectedId?: string | null;
  onSelect?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onSelectUnit?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onAddChild?: (parent: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onMove?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onMoveUnit?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onDelete?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onDeleteUnit?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onToggleActive?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onToggleActiveUnit?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  forceExpandAll?: boolean;
  className?: string;
}

interface FlatVisibleNode {
  unit: OrgUnitSummaryDto | OrgUnitEntity;
  depth: number;
  hasChildren: boolean;
  childCount: number;
  parentOrgUnitId?: string | null;
  siblingCount: number;
  indexInSiblings: number;
}

export function OrgTree({
  selectedId,
  onSelect,
  onSelectUnit,
  onAddChild,
  onMove,
  onMoveUnit,
  onDelete,
  onDeleteUnit,
  onToggleActive,
  onToggleActiveUnit,
  forceExpandAll,
  className,
}: OrgTreeProps) {
  const effectiveSelect = onSelect || onSelectUnit || (() => { });
  const effectiveMove = onMove || onMoveUnit;
  const effectiveDelete = onDelete || onDeleteUnit;
  const effectiveToggleActive = onToggleActive || onToggleActiveUnit;

  const { can } = usePermission();

  // Reference for virtualizer scroll container
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const treeId = React.useId();

  // Search filter states
  const [searchQuery, setSearchQuery] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");

  // Deep-link node ID resolved from window.location.search on mount (Part 2.4)
  const [deepLinkNodeId, setDeepLinkNodeId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const params = new URLSearchParams(window.location.search);
        const node = params.get("node");
        if (node) {
          setDeepLinkNodeId(node);
        }
      } catch {
        // Ignore URL parsing errors
      }
    }
  }, []);

  // Expansion set initialized from sessionStorage (Part 2.4 Persistence)
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = sessionStorage.getItem(SESSION_STORAGE_EXPANDED_KEY);
        if (saved) {
          return new Set(JSON.parse(saved));
        }
      } catch {
        // Fallback to default
      }
    }
    return new Set<string>();
  });

  const [focusedId, setFocusedId] = React.useState<string | null>(selectedId || null);
  const { data: directory, isLoading: isLoadingRoots, isError: isErrorRoots, refetch: refetchRoots } =
    useOrganizationDirectory();
  const activeUnitsList = React.useMemo(() => directory?.filter((unit) => unit.isActive) ?? [], [directory]);
  const childrenCache = React.useMemo(() => indexUnitChildren(activeUnitsList), [activeUnitsList]);
  const localMatches = debouncedSearch ? activeUnitsList.filter((unit) =>
    [unit.name, unit.nameAr, unit.code].some((value) => value?.toLowerCase().includes(debouncedSearch.toLowerCase()))
  ) : [];

  // Debounce search input (300ms)
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Sync expanded IDs to sessionStorage on change
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(
          SESSION_STORAGE_EXPANDED_KEY,
          JSON.stringify(Array.from(expandedIds))
        );
      } catch {
        // Ignore session storage quota errors
      }
    }
  }, [expandedIds]);

  const effectiveRoots = React.useMemo(() => {
    const ids = new Set(activeUnitsList.map((unit) => unit.orgUnitId));
    return activeUnitsList.filter((unit) => !unit.parentOrgUnitId || !ids.has(unit.parentOrgUnitId));
  }, [activeUnitsList]);
  const isScopedFragment = effectiveRoots.length > 0 && effectiveRoots.every((unit) => unit.parentOrgUnitId);

  // Expansion only changes which cached branches are visible.
  const availableBranchIds = React.useMemo(() => [...childrenCache.keys()], [childrenCache]);
  React.useEffect(() => {
    if (forceExpandAll === false) {
      setExpandedIds(new Set());
    } else if (forceExpandAll || availableBranchIds.length) {
      setExpandedIds((previous) => new Set([...previous, ...availableBranchIds]));
    }
  }, [forceExpandAll, availableBranchIds]);

  React.useEffect(() => {
    if (!deepLinkNodeId || !directory) return;
    const byId = new Map(directory.map((unit) => [unit.orgUnitId, unit]));
    const ancestors = new Set<string>();
    let parentId = byId.get(deepLinkNodeId)?.parentOrgUnitId;
    while (parentId && !ancestors.has(parentId)) {
      ancestors.add(parentId);
      parentId = byId.get(parentId)?.parentOrgUnitId;
    }
    if (ancestors.size) setExpandedIds((previous) => new Set([...previous, ...ancestors]));
    setFocusedId(deepLinkNodeId);
  }, [deepLinkNodeId, directory]);

  const toggleExpand = (unitId: string, event?: React.MouseEvent) => {
    event?.stopPropagation();
    setExpandedIds((previous) => {
      const next = new Set(previous);
      if (next.has(unitId)) next.delete(unitId);
      else next.add(unitId);
      return next;
    });
  };

  // Flatten visible tree nodes for virtualisation & keyboard navigation
  const flatVisibleNodes: FlatVisibleNode[] = React.useMemo(() => {
    const list: FlatVisibleNode[] = [];

    function traverse(
      nodes: (OrgUnitSummaryDto | OrgUnitEntity)[],
      depth: number,
    ) {
      nodes.forEach((node, index) => {
        const isExpanded = expandedIds.has(node.orgUnitId);
        const children = childrenCache.get(node.orgUnitId);
        const hasChildren = Boolean(children?.length);

        list.push({
          unit: node,
          depth,
          hasChildren,
          childCount: children?.length ?? 0,
          parentOrgUnitId: node.parentOrgUnitId,
          siblingCount: nodes.length,
          indexInSiblings: index,
        });

        if (isExpanded && children && children.length > 0) {
          traverse(children, depth + 1);
        }
      });
    }

    traverse(effectiveRoots, 0);
    return list;
  }, [effectiveRoots, expandedIds, childrenCache]);

  // Virtualizer for high-performance rendering (>200 items) (Part 2.4)
  const isVirtualised = flatVisibleNodes.length > 200;
  const rowVirtualizer = useVirtualizer({
    count: flatVisibleNodes.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => 58,
    overscan: 12,
  });

  const focusedIndex = Math.max(0, flatVisibleNodes.findIndex((node) => node.unit.orgUnitId === focusedId));
  const focusedUnitId = flatVisibleNodes[focusedIndex]?.unit.orgUnitId;
  function focusRow(index: number) {
    setFocusedId(flatVisibleNodes[index].unit.orgUnitId);
    if (isVirtualised) rowVirtualizer.scrollToIndex(index);
    else document.getElementById(`${treeId}-${flatVisibleNodes[index].unit.orgUnitId}`)?.scrollIntoView({ block: "nearest" });
  }

  // WAI-ARIA Treeview Keyboard Navigation Handler (Part 3.1)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.defaultPrevented || (e.target instanceof HTMLElement && e.target.closest("button, input, [role=menuitem]"))) return;
    if (flatVisibleNodes.length === 0) return;

    const validIndex = focusedIndex;
    const currentNode = flatVisibleNodes[validIndex];

    switch (e.key) {
      case "ArrowDown": {
        e.preventDefault();
        const nextIndex = Math.min(flatVisibleNodes.length - 1, validIndex + 1);
        focusRow(nextIndex);
        break;
      }
      case "ArrowUp": {
        e.preventDefault();
        const prevIndex = Math.max(0, validIndex - 1);
        focusRow(prevIndex);
        break;
      }
      case "ArrowRight": {
        e.preventDefault();
        if (currentNode.hasChildren) {
          if (!expandedIds.has(currentNode.unit.orgUnitId)) {
            // Expand closed node
            setExpandedIds((prev) => new Set(prev).add(currentNode.unit.orgUnitId));
          } else {
            // Move to first child if already open
            const nextIndex = validIndex + 1;
            if (flatVisibleNodes[nextIndex]?.parentOrgUnitId === currentNode.unit.orgUnitId) {
              focusRow(nextIndex);
            }
          }
        }
        break;
      }
      case "ArrowLeft": {
        e.preventDefault();
        if (expandedIds.has(currentNode.unit.orgUnitId)) {
          // Collapse open node
          setExpandedIds((prev) => {
            const next = new Set(prev);
            next.delete(currentNode.unit.orgUnitId);
            return next;
          });
        } else if (currentNode.parentOrgUnitId) {
          // Move focus to parent node
          const parentIndex = flatVisibleNodes.findIndex((node) => node.unit.orgUnitId === currentNode.parentOrgUnitId);
          if (parentIndex >= 0) focusRow(parentIndex);
        }
        break;
      }
      case "Enter":
      case " ": {
        e.preventDefault();
        if (currentNode) {
          effectiveSelect(currentNode.unit);
        }
        break;
      }
      case "Home": {
        e.preventDefault();
        if (flatVisibleNodes.length > 0) {
          focusRow(0);
        }
        break;
      }
      case "End": {
        e.preventDefault();
        if (flatVisibleNodes.length > 0) {
          focusRow(flatVisibleNodes.length - 1);
        }
        break;
      }
    }
  };

  return (
    <div
      className={cn("flex flex-col h-full bg-card rounded-md border border-border overflow-hidden", className)}
    >
      {/* Tree Toolbar: Search & View Controls */}
      <div className="shrink-0 space-y-2 border-b border-border px-4 py-3">
        <Input
          aria-label="Search organization hierarchy"
          inputSize="md"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name or code"
          startIcon={<Search className="h-4 w-4" />}
          endIcon={
            searchQuery ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="text-muted-foreground hover:text-foreground p-1"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null
          }
        />

        {/* Search Results Drawer */}
        {searchQuery.trim() && debouncedSearch && (
          <div className="p-2 rounded-lg bg-card dark:bg-background border border-border shadow-xs space-y-1.5 max-h-48 overflow-y-auto">
            <div className="flex items-center justify-between text-[15px] text-muted-foreground px-1 pb-1 border-b border-border/40 font-medium">
              <span>Search results ({localMatches.length})</span>
            </div>

            {localMatches.length > 0 ? (
              localMatches.map((result) => (
                <Button
                  type="button"
                  variant="ghost"
                  key={result.orgUnitId}
                  onClick={() => {
                    effectiveSelect(result);
                    setFocusedId(result.orgUnitId);
                    setSearchQuery("");
                  }}
                  className="flex h-auto w-full flex-col items-stretch gap-1 p-2 text-left text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground truncate">{result.name}</span>
                    <span className="text-[15px] text-muted-foreground bg-muted px-1 rounded">
                      {result.code}
                    </span>
                  </div>
                  {/* Ancestor Path Disambiguation (Part 2.4) */}
                  {result.parentName ? (
                    <UnitPath
                      path={[result.parentName]}
                      currentName={result.name}
                      showCurrent={false}
                      className="text-[15px] text-muted-foreground/80 mt-0.5"
                    />
                  ) : null}
                </Button>
              ))
            ) : (
              <p className="text-xs text-muted-foreground text-center py-2">
                No matching units found.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Scoped Fragment Header (Part 2.1) */}
      {isScopedFragment && (
        <div className="p-2.5 bg-amber-500/10 border-b border-amber-500/20 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2 shrink-0">
          <Lock className="h-3.5 w-3.5 text-amber-600 mt-0.5 shrink-0" />
          <div>
            <span className="font-bold">Your departments</span>
            <p className="text-[15px] text-muted-foreground leading-tight mt-0.5">
              You&apos;re seeing the parts of the organization you work with.
            </p>
          </div>
        </div>
      )}

      {/* Main Tree Scroll Container */}
      <div
        ref={scrollContainerRef}
        role="tree"
        aria-label="Organization tree"
        aria-activedescendant={focusedUnitId ? `${treeId}-${focusedUnitId}` : undefined}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        className="flex-1 overflow-y-auto focus:outline-none focus-visible:ring-1 focus-visible:ring-primary select-none"
      >
        {/* Loading State: Indented Skeletons (Part 2.7) */}
        {isLoadingRoots && flatVisibleNodes.length === 0 ? (
          <div className="space-y-2 p-2" aria-label="Loading organization list...">
            {[0, 1, 1, 2, 2, 3].map((depth, idx) => (
              <div
                key={idx}
                className="flex items-center h-9 gap-2"
                style={{ paddingInlineStart: `min(${depth * 16}px, 16%)` }}
              >
                <Skeleton className="h-5 w-5 rounded-md shrink-0" />
                <Skeleton className="h-4 w-16 rounded" />
                <Skeleton className="h-4 flex-1 max-w-[140px] rounded" />
              </div>
            ))}
          </div>
        ) : isErrorRoots ? (
          /* Error State with Retry (Part 2.7) */
          <div className="p-6 text-center space-y-3">
            <p className="text-xs text-destructive font-medium">
              Failed to load organization list.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetchRoots()}
              className="gap-1.5 text-xs h-7"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </Button>
          </div>
        ) : flatVisibleNodes.length === 0 ? (
          /* Empty State (Part 2.7) */
          <div className="p-6 text-center space-y-2">
            <p className="text-xs font-medium text-foreground">No organization units available.</p>
            <p className="text-[15px] text-muted-foreground">
              {isScopedFragment
                ? "No departments or teams found in your view."
                : "Add the first organization unit to begin."}
            </p>
          </div>
        ) : isVirtualised ? (
          /* Virtualised List Render (>200 items) (Part 2.4) */
          <div
            style={{
              height: `${rowVirtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const node = flatVisibleNodes[virtualRow.index];
              return (
                <div
                  key={node.unit.orgUnitId}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                >
                  <TreeRow
                    rowId={`${treeId}-${node.unit.orgUnitId}`}
                    node={node}
                    isExpanded={expandedIds.has(node.unit.orgUnitId)}
                    isSelected={selectedId === node.unit.orgUnitId}
                    isFocused={focusedUnitId === node.unit.orgUnitId}
                    onToggle={(e) => toggleExpand(node.unit.orgUnitId, e)}
                    onSelect={() => {
                      setFocusedId(node.unit.orgUnitId);
                      effectiveSelect(node.unit);
                    }}
                    onAddChild={onAddChild}
                    onMove={effectiveMove}
                    onDelete={effectiveDelete}
                    onToggleActive={effectiveToggleActive}
                    can={can}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          /* Standard Direct List Render (<=200 items) */
          <div>
            {flatVisibleNodes.map((node) => (
              <TreeRow
                key={node.unit.orgUnitId}
                rowId={`${treeId}-${node.unit.orgUnitId}`}
                node={node}
                isExpanded={expandedIds.has(node.unit.orgUnitId)}
                isSelected={selectedId === node.unit.orgUnitId}
                isFocused={focusedUnitId === node.unit.orgUnitId}
                onToggle={(e) => toggleExpand(node.unit.orgUnitId, e)}
                onSelect={() => {
                  setFocusedId(node.unit.orgUnitId);
                  effectiveSelect(node.unit);
                }}
                onAddChild={onAddChild}
                onMove={effectiveMove}
                onDelete={effectiveDelete}
                onToggleActive={effectiveToggleActive}
                can={can}
              />
            ))}
          </div>
        )}
      </div>

      <div role="status" className="shrink-0 border-t border-border bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
        {flatVisibleNodes.length} {flatVisibleNodes.length === 1 ? "unit" : "units"} visible
      </div>
    </div>
  );
}

/**
 * TreeRow — Individual accessible WAI-ARIA treeitem row.
 */
interface TreeRowProps {
  rowId: string;
  node: FlatVisibleNode;
  isExpanded: boolean;
  isSelected: boolean;
  isFocused: boolean;
  onToggle: (e: React.MouseEvent) => void;
  onSelect: () => void;
  onAddChild?: (parent: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onMove?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onDelete?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onToggleActive?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  can: (permission: string) => boolean;
}

function TreeRow({
  rowId,
  node,
  isExpanded,
  isSelected,
  isFocused,
  onToggle,
  onSelect,
  onAddChild,
  onMove,
  onDelete,
  onToggleActive,
  can,
}: TreeRowProps) {
  const { unit, depth, hasChildren, childCount, siblingCount, indexInSiblings } = node;
  const typeCode = unit.type?.code ?? unit.orgUnitType?.code ?? "DEPARTMENT";
  const statusType: OMSStatus = unit.isActive ? "active" : "terminated";

  return (
    <div
      id={rowId}
      role="treeitem"
      aria-expanded={hasChildren ? isExpanded : undefined}
      aria-level={depth + 1}
      aria-setsize={siblingCount}
      aria-posinset={indexInSiblings + 1}
      aria-selected={isSelected}
      onClick={onSelect}
      className={cn(
        "group flex h-[58px] cursor-pointer select-none items-center justify-between border-b border-border/70 px-2 text-foreground transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-3",
        isSelected
          ? "bg-primary/10"
          : isFocused
            ? "bg-muted"
            : "hover:bg-muted/50",
        !unit.isActive && "opacity-50"
      )}
    >
      {/* Left indent, expand toggle, and unit identity */}
      <div
        className="flex items-center h-full min-w-0 flex-1"
        style={{ paddingInlineStart: `min(${depth * 16}px, 16%)` }}
      >
        {/* Expand / Collapse Toggle */}
        <Button
          variant="ghost"
          size="icon"
          type="button"
          onClick={onToggle}
          aria-label={isExpanded ? `Collapse ${unit.name}` : `Expand ${unit.name}`}
          className={cn(
            "h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 shrink-0 transition-colors mr-1",
            !hasChildren && "invisible"
          )}
        >
          <ChevronDown aria-hidden="true" className={cn("size-4 motion-safe:transition-transform", !isExpanded && "-rotate-90")} />
        </Button>

        <OrgTypeIcon type={typeCode} size="xs" className="mr-2 shrink-0" />
        <div className="grid min-w-0 gap-0.5">
          <span title={unit.name} className="truncate text-sm font-semibold">{unit.name}</span>
          <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <span className="truncate" title={unit.code}>{unit.code}</span>
            {unit.nameAr && <span lang="ar" dir="rtl" className="truncate" title={unit.nameAr}>{unit.nameAr}</span>}
          </span>
        </div>
      </div>

      {/* Right-aligned Meta Badges & Action Menu */}
      <div className="flex items-center gap-1.5 shrink-0 ml-2">
        {/* Child Count */}
        {childCount > 0 && (
          <span title={`${childCount} direct subunits`} className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
            {childCount}
          </span>
        )}

        {/* Status Dot */}
        <StatusBadge status={statusType} size="sm" showDot={true} className="hidden sm:inline-flex" />

        {/* Hover Action Menu */}
        <div className="shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger
              onClick={(e) => e.stopPropagation()}
              className="h-6 w-6 rounded flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground focus:outline-none"
              aria-label={`Actions for ${unit.name}`}
            >
              <MoreVertical className="h-3.5 w-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 text-xs">
              <DropdownMenuItem onClick={onSelect} className="gap-2 cursor-pointer">
                <Eye className="h-3.5 w-3.5 text-primary" />
                View Details & Tabs
              </DropdownMenuItem>

              {can(ORG_PERMISSIONS.CREATE) && onAddChild && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddChild(unit);
                  }}
                  className="gap-2 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-emerald-600" />
                  Add under this
                </DropdownMenuItem>
              )}

              {can(ORG_PERMISSIONS.MOVE) && onMove && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    onMove(unit);
                  }}
                  className="gap-2 cursor-pointer"
                >
                  <ArrowRightLeft className="h-3.5 w-3.5 text-blue-600" />
                  Move
                </DropdownMenuItem>
              )}

              {can(ORG_PERMISSIONS.UPDATE) && onToggleActive && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleActive(unit);
                  }}
                  className="gap-2 cursor-pointer"
                >
                  <Power className="h-3.5 w-3.5 text-amber-600" />
                  {unit.isActive ? "Archive" : "Restore"}
                </DropdownMenuItem>
              )}

              {can(ORG_PERMISSIONS.DELETE) && onDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(unit);
                    }}
                    className="gap-2 text-destructive focus:text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}
