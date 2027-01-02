'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, Building2, ChevronDown, ChevronRight, Focus, Loader2, RefreshCw } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/components/ui/utils';
import { getEmployeeOrgChart, type OrgChartNode } from '@/lib/api/employees';
import type { OrgPathNode } from './types';

export interface FullOrgChartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employeeId: string;
  employeeName?: string;
  orgPath?: OrgPathNode[];
  triggerRef?: React.RefObject<HTMLElement | null>;
}

interface TreeHierarchyNode {
  node: OrgChartNode;
  children: TreeHierarchyNode[];
  parent?: TreeHierarchyNode | null;
}

export function FullOrgChartDialog({
  open,
  onOpenChange,
  employeeId,
  employeeName,
  orgPath,
  triggerRef,
}: FullOrgChartDialogProps) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [nodes, setNodes] = React.useState<OrgChartNode[]>([]);
  const [collapsedIds, setCollapsedIds] = React.useState<Set<string>>(new Set());
  const [focusedId, setFocusedId] = React.useState<string>(employeeId);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const nodeRefs = React.useRef<Map<string, HTMLDivElement>>(new Map());

  // Load org chart hierarchy whenever dialog opens or employeeId changes
  const loadChart = React.useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getEmployeeOrgChart(employeeId, {
        up: 3,
        down: 2,
        limit: 40,
      });
      setNodes(Array.isArray(data) ? data : []);
      setFocusedId(employeeId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load organization hierarchy.'
      );
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  React.useEffect(() => {
    if (open) {
      loadChart();
    }
  }, [open, loadChart]);

  // Center on this employee
  const handleCenterOnEmployee = React.useCallback(() => {
    const targetEl = nodeRefs.current.get(employeeId);
    if (targetEl) {
      targetEl.scrollIntoView?.({
        behavior: 'smooth',
        block: 'center',
        inline: 'center',
      });
      targetEl.focus?.();
      setFocusedId(employeeId);
    }
  }, [employeeId]);

  // Auto-center on load
  React.useEffect(() => {
    if (!loading && nodes.length > 0) {
      const timer = setTimeout(() => {
        handleCenterOnEmployee();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [loading, nodes, handleCenterOnEmployee]);

  // Construct hierarchy
  const treeRoots = React.useMemo(() => {
    const nodeMap = new Map<string, TreeHierarchyNode>();

    for (const item of nodes) {
      nodeMap.set(item.employeeId, {
        node: item,
        children: [],
        parent: null,
      });
    }

    const roots: TreeHierarchyNode[] = [];

    for (const item of nodes) {
      const current = nodeMap.get(item.employeeId);
      if (!current) continue;

      if (item.parentId && nodeMap.has(item.parentId)) {
        const parent = nodeMap.get(item.parentId)!;
        current.parent = parent;
        parent.children.push(current);
      } else {
        roots.push(current);
      }
    }

    return roots;
  }, [nodes]);

  const toggleCollapse = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Keyboard navigation between nodes: ArrowUp, ArrowDown, ArrowLeft, ArrowRight
  const handleKeyDown = (
    e: React.KeyboardEvent,
    current: TreeHierarchyNode
  ) => {
    const isRtl = document.dir === 'rtl';

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (current.parent) {
        const parentId = current.parent.node.employeeId;
        const el = nodeRefs.current.get(parentId);
        if (el) {
          el.focus();
          setFocusedId(parentId);
        }
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const isCollapsed = collapsedIds.has(current.node.employeeId);
      if (!isCollapsed && current.children.length > 0) {
        const firstChildId = current.children[0].node.employeeId;
        const el = nodeRefs.current.get(firstChildId);
        if (el) {
          el.focus();
          setFocusedId(firstChildId);
        }
      }
    } else if (
      (e.key === 'ArrowRight' && !isRtl) ||
      (e.key === 'ArrowLeft' && isRtl)
    ) {
      e.preventDefault();
      if (current.parent) {
        const siblings = current.parent.children;
        const idx = siblings.findIndex(
          (s) => s.node.employeeId === current.node.employeeId
        );
        if (idx !== -1 && idx < siblings.length - 1) {
          const nextSiblingId = siblings[idx + 1].node.employeeId;
          const el = nodeRefs.current.get(nextSiblingId);
          if (el) {
            el.focus();
            setFocusedId(nextSiblingId);
          }
        }
      }
    } else if (
      (e.key === 'ArrowLeft' && !isRtl) ||
      (e.key === 'ArrowRight' && isRtl)
    ) {
      e.preventDefault();
      if (current.parent) {
        const siblings = current.parent.children;
        const idx = siblings.findIndex(
          (s) => s.node.employeeId === current.node.employeeId
        );
        if (idx > 0) {
          const prevSiblingId = siblings[idx - 1].node.employeeId;
          const el = nodeRefs.current.get(prevSiblingId);
          if (el) {
            el.focus();
            setFocusedId(prevSiblingId);
          }
        }
      }
    } else if (e.key === ' ' || e.key === 'Enter') {
      if (current.children.length > 0) {
        e.preventDefault();
        toggleCollapse(current.node.employeeId, e as any);
      }
    }
  };

  // Render tree item recursively
  const renderTreeNode = (item: TreeHierarchyNode) => {
    const isSelf = item.node.employeeId === employeeId;
    const isCollapsed = collapsedIds.has(item.node.employeeId);
    const hasChildren = item.children.length > 0;
    const isFocused = focusedId === item.node.employeeId;

    return (
      <li
        key={item.node.employeeId}
        role="treeitem"
        aria-expanded={hasChildren ? !isCollapsed : undefined}
        aria-selected={isSelf}
        className="relative flex flex-col items-center"
      >
        {/* Node card */}
        <div
          ref={(node) => {
            if (node) {
              nodeRefs.current.set(item.node.employeeId, node);
            } else {
              nodeRefs.current.delete(item.node.employeeId);
            }
          }}
          tabIndex={isFocused ? 0 : -1}
          onFocus={() => setFocusedId(item.node.employeeId)}
          onKeyDown={(e) => handleKeyDown(e, item)}
          className={cn(
            'group relative flex w-60 flex-col rounded-xl border p-3 text-start shadow-2xs transition-all outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
            isSelf
              ? 'border-primary bg-primary/5 ring-1 ring-primary/40'
              : 'border-border/80 bg-card hover:border-border hover:shadow-xs'
          )}
        >
          {/* Header facts */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold',
                  isSelf
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                )}
                aria-hidden="true"
              >
                {item.node.initials || 'EM'}
              </div>

              <div className="min-w-0 flex-1">
                {item.node.canOpen ? (
                  <Link
                    href={`/app/employees/${encodeURIComponent(item.node.employeeId)}`}
                    onClick={() => onOpenChange(false)}
                    className="block truncate text-xs font-bold text-foreground hover:text-primary hover:underline"
                    title={item.node.displayName}
                  >
                    {item.node.displayName}
                  </Link>
                ) : (
                  <span
                    className="block truncate text-xs font-bold text-foreground"
                    title={item.node.displayName}
                  >
                    {item.node.displayName}
                  </span>
                )}
                <span
                  className="block truncate text-[11px] text-muted-foreground"
                  title={item.node.designation}
                >
                  {item.node.designation}
                </span>
              </div>
            </div>

            {/* Badges */}
            <div className="flex flex-col items-end gap-1 shrink-0">
              {isSelf && (
                <Badge
                  variant="default"
                  className="px-1.5 py-0 text-[11px] font-semibold tracking-wide"
                >
                  This employee
                </Badge>
              )}
              {item.node.isOutsourced && (
                <Badge
                  variant="secondary"
                  className="px-1.5 py-0 text-[11px] text-muted-foreground"
                >
                  {item.node.vendorName || 'Outsourced'}
                </Badge>
              )}
            </div>
          </div>

          {/* Expand/Collapse Button for parents */}
          {hasChildren && (
            <div className="mt-2.5 flex items-center justify-between border-t border-border/40 pt-2 text-[11px] text-muted-foreground">
              <span>{item.children.length} direct report{item.children.length === 1 ? '' : 's'}</span>
              <button
                type="button"
                aria-label={isCollapsed ? 'Expand direct reports' : 'Collapse direct reports'}
                onClick={(e) => toggleCollapse(item.node.employeeId, e)}
                className="inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {isCollapsed ? (
                  <ChevronRight className="size-3.5 rtl:-scale-x-100" />
                ) : (
                  <ChevronDown className="size-3.5" />
                )}
              </button>
            </div>
          )}
        </div>

        {/* Child nodes */}
        {hasChildren && !isCollapsed && (
          <div className="relative mt-6 flex flex-col items-center">
            {/* Vertical connector from parent to horizontal rail */}
            <div
              className="absolute -top-6 h-6 w-px bg-border/80"
              aria-hidden="true"
            />

            <ol
              role="group"
              aria-label={`Direct reports of ${item.node.displayName}`}
              className="flex items-start gap-6 pt-2"
            >
              {item.children.map((child, index) => {
                const isOnly = item.children.length === 1;
                const isFirst = index === 0;
                const isLast = index === item.children.length - 1;

                return (
                  <div
                    key={child.node.employeeId}
                    className="relative flex flex-col items-center"
                  >
                    {/* Horizontal rail connector */}
                    {!isOnly && (
                      <div
                        className={cn(
                          'absolute -top-2 h-px bg-border/80',
                          isFirst
                            ? 'start-1/2 end-0'
                            : isLast
                            ? 'start-0 end-1/2'
                            : 'start-0 end-0'
                        )}
                        aria-hidden="true"
                      />
                    )}

                    {/* Vertical connector down into child */}
                    <div
                      className="absolute -top-2 h-2 w-px bg-border/80"
                      aria-hidden="true"
                    />

                    {renderTreeNode(child)}
                  </div>
                );
              })}
            </ol>
          </div>
        )}
      </li>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-5xl h-[80vh] flex flex-col p-0 gap-0 overflow-hidden"
        data-testid="full-org-chart-dialog"
        onCloseAutoFocus={(e) => {
          if (triggerRef?.current) {
            e.preventDefault();
            triggerRef.current.focus();
          }
        }}
      >
        {/* Header */}
        <DialogHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-center justify-between shrink-0">
          <div>
            <DialogTitle className="text-base font-bold text-foreground">
              Organization chart
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Organization unit placement and reporting hierarchy for {employeeName || 'this employee'}.
            </DialogDescription>
          </div>

          <div className="flex items-center gap-2 me-6">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCenterOnEmployee}
              className="h-8 min-h-[32px] px-2.5 text-xs font-medium gap-1.5"
            >
              <Focus className="size-3.5" aria-hidden="true" />
              <span>Center on this employee</span>
            </Button>
          </div>
        </DialogHeader>

        {/* Organization Unit Hierarchy Strip (Primary Layer) */}
        {orgPath && orgPath.length > 0 && (
          <div className="border-b border-secondary/15 bg-secondary/5 dark:bg-secondary-light/8 px-6 py-3 shrink-0">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-secondary dark:text-secondary-light mb-1.5">
              Organization structure
            </p>
            <nav aria-label="Organization unit hierarchy" className="flex flex-wrap items-center gap-1.5 text-xs">
              <Building2 className="size-3.5 text-secondary dark:text-secondary-light shrink-0 me-0.5" aria-hidden="true" />
              {orgPath.map((unit, idx) => {
                const isLast = idx === orgPath.length - 1;
                return (
                  <React.Fragment key={unit.id || idx}>
                    {idx > 0 && (
                      <ChevronRight className="size-3.5 text-muted-foreground rtl:-scale-x-100 shrink-0" aria-hidden="true" />
                    )}
                    <span
                      className={cn(
                        'rounded-lg px-2 py-0.5',
                        isLast
                          ? 'bg-primary/15 font-bold text-foreground ring-1 ring-primary/35'
                          : 'bg-card/80 border border-border/60 font-medium text-muted-foreground'
                      )}
                    >
                      {unit.name}
                    </span>
                  </React.Fragment>
                );
              })}
            </nav>
          </div>
        )}

        {/* Canvas Body */}
        <div
          ref={containerRef}
          className="flex-1 overflow-auto bg-muted/10 p-8 flex items-center justify-center focus:outline-hidden"
          tabIndex={-1}
        >
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground py-12">
              <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
              <p className="text-xs font-medium">Loading organization structure…</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center gap-3 text-center py-12 max-w-sm">
              <AlertCircle className="size-8 text-destructive" aria-hidden="true" />
              <p className="text-sm font-semibold text-foreground">Could not load hierarchy</p>
              <p className="text-xs text-muted-foreground">{error}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={loadChart}
                className="mt-2 gap-1.5"
              >
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
            </div>
          ) : nodes.length === 0 ? (
            <p className="text-xs text-muted-foreground">No hierarchy records available.</p>
          ) : (
            <ol
              role="tree"
              aria-label="Full organization chart"
              className="flex items-start justify-center"
            >
              {treeRoots.map(renderTreeNode)}
            </ol>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
