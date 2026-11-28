"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  BaseEdge,
  getSmoothStepPath,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useNodesState,
  useEdgesState,
  useViewport,
  MiniMap,
  Node,
  NodeTypes,
  type Edge,
  type EdgeProps,
  type EdgeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import {
  RotateCw,
  RefreshCw,
  Plus,
  Building2,
  Info,
  ArrowUpRight,
  ArrowLeftRight,
  ArrowUpDown,
  LocateFixed,
  Maximize,
  Minus,
  X,
  Search,
} from "lucide-react";

import { OrgTypeIcon } from "./OrgTypeIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { OrgChartNode, CollapsedSiblingsCard, DottedCanvasGrid } from "./chart";
import { computeTreeLayout, LayoutOrientation } from "@/lib/org-chart/tree-layout";
import { useOrgChartLayoutPersistence } from "@/hooks/useOrgChartLayoutPersistence";
import { indexUnitChildren, useOrganizationDirectory } from "./useOrganizationDirectory";
import { OrgUnitSummaryDto, OrgUnitEntity } from "@/lib/types/organization.types";
import { cn } from "@/lib/utils";

const nodeTypes: NodeTypes = {
  orgUnitNode: OrgChartNode as React.ComponentType<any>,
  collapsedSiblingsNode: CollapsedSiblingsCard as React.ComponentType<any>,
};

type ReportingEdge = Edge<{
  selection: string;
  delay: number;
  duration: number;
}, "reportingPath">;

function ReportingPathEdge({ id, style, data, sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition }: EdgeProps<ReportingEdge>) {
  const [path] = getSmoothStepPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });
  return <>
    <BaseEdge id={id} path={path} style={style} />
    {data && <motion.path
      key={data.selection}
      aria-hidden="true"
      data-reporting-trace
      className="pointer-events-none"
      d={path}
      fill="none"
      stroke="var(--org-chart-highlight)"
      strokeWidth={4}
      strokeLinecap="round"
      style={{ filter: "drop-shadow(0 0 3px color-mix(in srgb, var(--org-chart-highlight) 75%, transparent)) drop-shadow(0 0 8px color-mix(in srgb, var(--org-chart-highlight) 55%, transparent))" }}
      initial={data.duration ? { pathLength: 0, opacity: 0 } : false}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ pathLength: { delay: data.delay, duration: data.duration, ease: "linear" }, opacity: { delay: data.delay, duration: 0 } }}
    />}
  </>;
}

const edgeTypes: EdgeTypes = { reportingPath: ReportingPathEdge };

const fitPadding = { top: "92px", right: "24px", bottom: "76px", left: "24px" } as const;

const SIBLING_THRESHOLD = 100;

const STORAGE_KEY_EXPANDED = "oms_org_chart_expanded_v3";
const STORAGE_KEY_ORIENTATION = "oms_org_chart_orientation_v1";

export interface OrgChartCanvasProps {
  selectedUnitId?: string | null;
  onSelectUnit?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onOpenDetails?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onAddUnit?: () => void;
  onAddChild?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onClearSelection?: () => void;
  onSwitchToList?: () => void;
  deepLinkUnitId?: string | null;
  /**
   * Whether dragging is disabled (e.g. while Move flow, Add flow, or detail panel is open).
   */
  isLocked?: boolean;
  /**
   * User identifier for persisting personal layout in localStorage per Part 1.2 / Part 5.
   */
  userId?: string;
  /**
   * Whether an element is actively being dragged (raises dot grid opacity to 12% per Part 2).
   */
  isDragging?: boolean;
  className?: string;
}

function OrgChartCanvasInner({
  selectedUnitId,
  onSelectUnit,
  onOpenDetails,
  onAddUnit,
  onAddChild,
  onClearSelection,
  onSwitchToList,
  deepLinkUnitId,
  isLocked = false,
  userId = "default",
  isDragging,
  className,
}: OrgChartCanvasProps) {
  const reactFlowInstance = useReactFlow();
  const reducedMotion = useReducedMotion();
  const [internalIsDragging, setInternalIsDragging] = React.useState(false);
  const [draggedNodeId, setDraggedNodeId] = React.useState<string | null>(null);
  const effectiveIsDragging = isDragging ?? internalIsDragging;

  const isOptionPressedRef = React.useRef(false);

  // Track Alt / Option key for free drag (bypassing snap per Part 1.4)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey) isOptionPressedRef.current = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (!e.altKey) isOptionPressedRef.current = false;
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  // Layout & Viewport States
  const [orientation, setOrientation] = React.useState<LayoutOrientation>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = sessionStorage.getItem(STORAGE_KEY_ORIENTATION);
        if (saved === "TB" || saved === "LR") return saved;
      } catch {
        // Fallback to default
      }
    }
    return "TB";
  });

  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = sessionStorage.getItem(STORAGE_KEY_EXPANDED);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return new Set(parsed);
        }
      } catch {
        // Fallback to default
      }
    }
    return new Set<string>();
  });

  const [showAllSiblingsForParents, setShowAllSiblingsForParents] = React.useState<Set<string>>(
    new Set()
  );

  const { data: directory, isLoading: isLoadingRoots, isError: isErrorRoots, refetch: refetchRoots } =
    useOrganizationDirectory();
  const activeUnitsList = React.useMemo(() => directory?.filter((unit) => unit.isActive) ?? [], [directory]);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [focusRequest, setFocusRequest] = React.useState<string | null>(null);
  const searchResults = React.useMemo(() => {
    if (!searchOpen) return [];
    const terms = searchQuery.trim().toLowerCase().split(/\s+/);
    return activeUnitsList.filter((unit) => {
      const searchable = [unit.name, unit.code, unit.parentName, unit.head?.displayName, unit.head?.userDisplayName].join(" ").toLowerCase();
      return terms.every((term) => searchable.includes(term));
    }).slice(0, 40);
  }, [activeUnitsList, searchOpen, searchQuery]);
  const childrenCache = React.useMemo(() => indexUnitChildren(activeUnitsList), [activeUnitsList]);

  const effectiveRoots = React.useMemo(() => {
    const ids = new Set(activeUnitsList.map((unit) => unit.orgUnitId));
    return activeUnitsList.filter((unit) => !unit.parentOrgUnitId || !ids.has(unit.parentOrgUnitId));
  }, [activeUnitsList]);
  const isScopedFragment = effectiveRoots.length > 0 && effectiveRoots.every((unit) => unit.parentOrgUnitId);
  const rootUnitId = effectiveRoots[0]?.orgUnitId ?? "root";
  const activeUnitIds = React.useMemo(() => new Set(activeUnitsList.map((unit) => unit.orgUnitId)), [activeUnitsList]);

  const {
    positions: customPositions,
    setNodePosition,
    updatePositions,
    undo,
    redo,
    resetLayout,
    canUndo,
    canRedo,
    hasCustomPositions,
  } = useOrgChartLayoutPersistence({
    userId,
    rootUnitId,
    activeUnitIds,
  });

  // Indicator and Reset Confirmation States (Part 4)
  const [isIndicatorFaded, setIsIndicatorFaded] = React.useState(false);
  const [isHoveringTopLeft, setIsHoveringTopLeft] = React.useState(false);
  const [showConfirmReset, setShowConfirmReset] = React.useState(false);
  const [isResetting, setIsResetting] = React.useState(false);
  const fadeTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  const { zoom } = useViewport();
  const zoomPercentage = Math.round((zoom || 1) * 100);

  // Custom layout indicator 4s fade-out timer (Part 4)
  React.useEffect(() => {
    if (hasCustomPositions) {
      setIsIndicatorFaded(false);
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = setTimeout(() => {
        setIsIndicatorFaded(true);
      }, 4000);
    } else {
      setIsIndicatorFaded(false);
    }
    return () => {
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    };
  }, [hasCustomPositions, customPositions]);

  const performReset = React.useCallback(() => {
    setIsResetting(true);
    resetLayout();
    setTimeout(() => {
      setIsResetting(false);
    }, 350);
  }, [resetLayout]);

  const handleRequestReset = React.useCallback(() => {
    if (!hasCustomPositions) return;
    const movedCount = Object.keys(customPositions).length;
    if (movedCount > 5) {
      setShowConfirmReset(true);
    } else {
      performReset();
    }
  }, [hasCustomPositions, customPositions, performReset]);

  // Persist state changes in sessionStorage
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(STORAGE_KEY_ORIENTATION, orientation);
      } catch {
        // Ignore
      }
    }
  }, [orientation]);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(
          STORAGE_KEY_EXPANDED,
          JSON.stringify(Array.from(expandedIds))
        );
      } catch {
        // Ignore
      }
    }
  }, [expandedIds]);

  const initializedExpansion = React.useRef(false);
  React.useEffect(() => {
    if (!activeUnitsList.length || initializedExpansion.current) return;
    initializedExpansion.current = true;
    if (expandedIds.size === 0) setExpandedIds(new Set(childrenCache.keys()));
  }, [activeUnitsList, childrenCache, expandedIds.size]);

  const handleToggleExpand = React.useCallback((unitId: string) => {
    setExpandedIds((previous) => {
      const next = new Set(previous);
      if (next.has(unitId)) next.delete(unitId);
      else next.add(unitId);
      return next;
    });
  }, []);

  // Show all siblings in a single branch Handler
  const handleShowAllSiblings = React.useCallback((parentId: string) => {
    setShowAllSiblingsForParents((prev) => {
      const next = new Set(prev);
      next.add(parentId);
      return next;
    });
  }, []);

  React.useEffect(() => {
    const revealUnitId = focusRequest ?? selectedUnitId ?? deepLinkUnitId;
    if (!revealUnitId || !directory) return;
    const byId = new Map(directory.map((unit) => [unit.orgUnitId, unit]));
    const ancestors = new Set<string>();
    let parentId = byId.get(revealUnitId)?.parentOrgUnitId;
    while (parentId && !ancestors.has(parentId)) {
      ancestors.add(parentId);
      parentId = byId.get(parentId)?.parentOrgUnitId;
    }
    const hiddenBranches = [...ancestors].filter((id) => (childrenCache.get(id)?.length ?? 0) > SIBLING_THRESHOLD);
    if (hiddenBranches.length) setShowAllSiblingsForParents((previous) =>
      hiddenBranches.some((id) => !previous.has(id)) ? new Set([...previous, ...hiddenBranches]) : previous
    );
    if (ancestors.size) setExpandedIds((previous) => {
      const missing = [...ancestors].filter((id) => !previous.has(id));
      return missing.length ? new Set([...previous, ...missing]) : previous;
    });
  }, [childrenCache, deepLinkUnitId, directory, focusRequest, selectedUnitId]);

  // 7. Compute Layout Nodes & Edges (with Custom Positions & Part 1.5 Collision Avoidance)
  const computedLayout = React.useMemo(() => {
    const rawLayout = computeTreeLayout(effectiveRoots, childrenCache, {
      orientation,
      expandedIds,
      showAllSiblingsForParents,
      selectedUnitId,
      siblingThreshold: SIBLING_THRESHOLD,
      nodeWidth: 280,
      nodeHeight: 180,
      spacingX: 64,
      spacingY: 140, // Generous breathing room between parent and child levels
    });

    const CARD_WIDTH = 280;
    const CARD_HEIGHT = 180;
    const GRID_STEP = 24;

    // Placed positions map
    const placedPositions: Record<string, { x: number; y: number }> = {};

    // First place nodes that have explicit customPositions saved by user
    for (const node of rawLayout.nodes) {
      if (customPositions[node.id]) {
        placedPositions[node.id] = { ...customPositions[node.id] };
      }
    }

    // Helper: checks collision with already placed cards
    const isOverlapping = (x: number, y: number, excludeId: string) => {
      for (const [id, pos] of Object.entries(placedPositions)) {
        if (id === excludeId) continue;
        const overlapX = Math.abs(x - pos.x) < CARD_WIDTH + GRID_STEP;
        const overlapY = Math.abs(y - pos.y) < CARD_HEIGHT + GRID_STEP;
        if (overlapX && overlapY) return true;
      }
      return false;
    };

    // Second: place new/expanded nodes at computed auto-layout position
    // If overlapping, offset by one grid step (24px) until clear (Part 1.5)
    for (const node of rawLayout.nodes) {
      if (!placedPositions[node.id]) {
        let posX = Math.round(node.position.x / GRID_STEP) * GRID_STEP;
        let posY = Math.round(node.position.y / GRID_STEP) * GRID_STEP;

        let iterations = 0;
        while (isOverlapping(posX, posY, node.id) && iterations < 50) {
          if (orientation === "TB") {
            posY += GRID_STEP;
          } else {
            posX += GRID_STEP;
          }
          iterations++;
        }

        placedPositions[node.id] = { x: posX, y: posY };
      }
    }

    // Attach interaction callbacks & drag state to node data
    const nodesWithHandlers = rawLayout.nodes.map((node) => {
      const pos = placedPositions[node.id] || node.position;
      const isBeingDragged = draggedNodeId === node.id;

      if (node.type === "collapsedSiblingsNode") {
        return {
          ...node,
          position: pos,
          draggable: false,
          data: {
            ...node.data,
            orientation,
            onShowAllSiblings: handleShowAllSiblings,
          },
        };
      }

      return {
        ...node,
        position: pos,
        draggable: !isLocked,
        data: {
          ...node.data,
          childCount: childrenCache.get(node.id)?.length ?? node.data.childCount,
          orientation,
          isDraggingNode: isBeingDragged,
          onSelectUnit,
          onOpenDetails,
          onToggleExpand: handleToggleExpand,
        },
      };
    });

    const reportingPath = new Map<string, number>();
    if (selectedUnitId) {
      const incomingByUnit = new Map(rawLayout.edges.map((edge) => [edge.target, edge]));
      let edge = incomingByUnit.get(selectedUnitId);
      while (edge && !reportingPath.has(edge.id)) {
        reportingPath.set(edge.id, reportingPath.size);
        edge = incomingByUnit.get(edge.source);
      }
    }
    const traceDuration = reducedMotion ? 0 : Math.min(0.3, 0.85 / Math.max(1, reportingPath.size));

    return {
      nodes: nodesWithHandlers,
      edges: rawLayout.edges.map((edge) => {
        const distanceFromSelection = reportingPath.get(edge.id);
        if (distanceFromSelection === undefined || !selectedUnitId) return edge;
        return {
          ...edge,
          type: "reportingPath",
          zIndex: 2,
          data: {
            selection: selectedUnitId,
            delay: (reportingPath.size - 1 - distanceFromSelection) * traceDuration,
            duration: traceDuration,
          },
        };
      }),
      bounds: rawLayout.bounds,
    };
  }, [
    effectiveRoots,
    childrenCache,
    orientation,
    expandedIds,
    showAllSiblingsForParents,
    selectedUnitId,
    reducedMotion,
    customPositions,
    draggedNodeId,
    isLocked,
    onSelectUnit,
    onOpenDetails,
    handleToggleExpand,
    handleShowAllSiblings,
  ]);

  // Live node & edge states for ReactFlow real-time 60fps drag preview
  const [nodes, setNodes, onNodesChange] = useNodesState(computedLayout.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(computedLayout.edges);

  // Sync computed layout changes into nodes and edges state
  React.useEffect(() => {
    setNodes(computedLayout.nodes);
  }, [computedLayout.nodes, setNodes]);

  React.useEffect(() => {
    setEdges(computedLayout.edges);
  }, [computedLayout.edges, setEdges]);

  // 8. Auto-center on initial layout, orientation change, or deep link
  React.useEffect(() => {
    if (computedLayout.nodes.length > 0) {
      const timer = setTimeout(() => {
        try {
          reactFlowInstance.fitView({ padding: fitPadding, duration: reducedMotion ? 0 : 400 });
        } catch {
          // Viewport not yet mounted
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [computedLayout.nodes.length, orientation, reactFlowInstance, reducedMotion]);

  // Center once the requested unit and its ancestors are visible.
  React.useEffect(() => {
    const targetId = focusRequest ?? (!selectedUnitId || selectedUnitId === deepLinkUnitId ? deepLinkUnitId : null);
    if (targetId) {
      const targetNode = computedLayout.nodes.find((node) => node.id === targetId);
      if (targetNode) {
        const timer = setTimeout(() => {
          try {
            reactFlowInstance.setCenter(
              targetNode.position.x + 140,
              targetNode.position.y + 90,
              { zoom: 0.9, duration: reducedMotion ? 0 : 500 }
            );
            if (focusRequest) setFocusRequest(null);
          } catch {
            // Viewport not ready
          }
        }, 200);
        return () => clearTimeout(timer);
      }
    }
  }, [deepLinkUnitId, focusRequest, selectedUnitId, computedLayout.nodes, reactFlowInstance, reducedMotion]);

  // 9. Node Drag Handlers (Part 3.1 - 3.3)
  const handleNodeDragStart = React.useCallback(
    (_event: MouseEvent | TouchEvent, node: Node) => {
      if (isLocked) return;
      setDraggedNodeId(node.id);
      setInternalIsDragging(true);
    },
    [isLocked]
  );

  // Auto-pan when within 60px of a canvas edge, capped at 8px/frame (Part 3.2)
  const handleNodeDrag = React.useCallback(
    (event: MouseEvent | TouchEvent, _node: Node) => {
      const flowEl = document.querySelector(".react-flow");
      if (flowEl) {
        const rect = flowEl.getBoundingClientRect();
        const EDGE_THRESHOLD = 60;
        const MAX_PAN_SPEED = 8;

        const clientX = "clientX" in event ? event.clientX : (event.touches?.[0]?.clientX ?? 0);
        const clientY = "clientY" in event ? event.clientY : (event.touches?.[0]?.clientY ?? 0);

        let panX = 0;
        let panY = 0;

        if (clientX < rect.left + EDGE_THRESHOLD) {
          panX = Math.max(
            -MAX_PAN_SPEED,
            -((rect.left + EDGE_THRESHOLD - clientX) / EDGE_THRESHOLD) * MAX_PAN_SPEED
          );
        } else if (clientX > rect.right - EDGE_THRESHOLD) {
          panX = Math.min(
            MAX_PAN_SPEED,
            ((clientX - (rect.right - EDGE_THRESHOLD)) / EDGE_THRESHOLD) * MAX_PAN_SPEED
          );
        }

        if (clientY < rect.top + EDGE_THRESHOLD) {
          panY = Math.max(
            -MAX_PAN_SPEED,
            -((rect.top + EDGE_THRESHOLD - clientY) / EDGE_THRESHOLD) * MAX_PAN_SPEED
          );
        } else if (clientY > rect.bottom - EDGE_THRESHOLD) {
          panY = Math.min(
            MAX_PAN_SPEED,
            ((clientY - (rect.bottom - EDGE_THRESHOLD)) / EDGE_THRESHOLD) * MAX_PAN_SPEED
          );
        }

        if (panX !== 0 || panY !== 0) {
          const viewport = reactFlowInstance.getViewport();
          reactFlowInstance.setViewport({
            x: viewport.x - panX,
            y: viewport.y - panY,
            zoom: viewport.zoom,
          });
        }
      }
    },
    [reactFlowInstance]
  );

  // Snap to 24px grid on release unless Option key is held (Part 3.3)
  const handleNodeDragStop = React.useCallback(
    (event: MouseEvent | TouchEvent, node: Node) => {
      setDraggedNodeId(null);
      setInternalIsDragging(false);

      const GRID_STEP = 24;
      const isAltPressed = "altKey" in event ? Boolean(event.altKey) : false;
      const isFree = isOptionPressedRef.current || isAltPressed;

      const finalX = isFree
        ? node.position.x
        : Math.round(node.position.x / GRID_STEP) * GRID_STEP;
      const finalY = isFree
        ? node.position.y
        : Math.round(node.position.y / GRID_STEP) * GRID_STEP;

      setNodePosition(node.id, { x: finalX, y: finalY }, true);
    },
    [setNodePosition]
  );

  // 10. Keyboard Navigation & Shortcuts (Part 3.4, Part 3.5, Part 9)
  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (!e.currentTarget.contains(e.target as globalThis.Node) || e.defaultPrevented || (e.target instanceof HTMLElement && e.target.closest("button, input"))) return;

      // Undo: Cmd+Z / Ctrl+Z (Part 3.4)
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
        return;
      }

      // Redo: Cmd+Shift+Z / Ctrl+Shift+Z / Ctrl+Y (Part 3.4)
      if (
        ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "z") ||
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y")
      ) {
        e.preventDefault();
        redo();
        return;
      }

      // Keyboard Nudging (Part 3.5): Shift+arrow = 24px, Option+Shift+arrow = 1px
      if (
        selectedUnitId &&
        (e.key === "ArrowDown" ||
          e.key === "ArrowUp" ||
          e.key === "ArrowLeft" ||
          e.key === "ArrowRight")
      ) {
        if (e.shiftKey) {
          e.preventDefault();
          const step = e.altKey ? 1 : 24;
          const currentNode = computedLayout.nodes.find((n) => n.id === selectedUnitId);
          const currentPos = customPositions[selectedUnitId] ||
            currentNode?.position || { x: 0, y: 0 };

          let dx = 0;
          let dy = 0;
          if (e.key === "ArrowLeft") dx = -step;
          if (e.key === "ArrowRight") dx = step;
          if (e.key === "ArrowUp") dy = -step;
          if (e.key === "ArrowDown") dy = step;

          setNodePosition(
            selectedUnitId,
            { x: currentPos.x + dx, y: currentPos.y + dy },
            true
          );
          return;
        }
      }

      // +/- Zoom Controls
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        reactFlowInstance.zoomIn({ duration: reducedMotion ? 0 : 200 });
        return;
      }
      if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        reactFlowInstance.zoomOut({ duration: reducedMotion ? 0 : 200 });
        return;
      }
      if (e.key === "0") {
        e.preventDefault();
        reactFlowInstance.fitView({ padding: fitPadding, duration: reducedMotion ? 0 : 300 });
        return;
      }

      // Arrow navigation between cards
      if (
        e.key === "ArrowDown" ||
        e.key === "ArrowUp" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        const unitNodes = computedLayout.nodes.filter(
          (n) => n.type === "orgUnitNode"
        );
        if (unitNodes.length === 0) return;

        const currentIndex = unitNodes.findIndex(
          (n) => n.id === selectedUnitId
        );
        let nextIndex = 0;

        if (currentIndex === -1) {
          nextIndex = 0;
        } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          nextIndex = (currentIndex + 1) % unitNodes.length;
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          nextIndex = (currentIndex - 1 + unitNodes.length) % unitNodes.length;
        }

        const nextNode = unitNodes[nextIndex];
        const unitData = nextNode?.data as any;
        if (unitData && unitData.unit) {
          e.preventDefault();
          onSelectUnit?.(unitData.unit);
          try {
            reactFlowInstance.setCenter(
              nextNode.position.x + 140,
              nextNode.position.y + 90,
              { zoom: 0.9, duration: reducedMotion ? 0 : 300 }
            );
          } catch {
            // Ignore
          }
        }
      }

      // Enter / Space to open details
      if (e.key === "Enter" || e.key === " ") {
        if (selectedUnitId) {
          const selectedNode = computedLayout.nodes.find(
            (n) => n.id === selectedUnitId
          );
          const selectedData = selectedNode?.data as any;
          if (selectedData && selectedData.unit) {
            e.preventDefault();
            onOpenDetails?.(selectedData.unit);
          }
        }
      }
    },
    [
      reactFlowInstance,
      reducedMotion,
      computedLayout.nodes,
      selectedUnitId,
      customPositions,
      setNodePosition,
      undo,
      redo,
      onSelectUnit,
      onOpenDetails,
    ]
  );

  const selectedNode = computedLayout.nodes.find((node) => node.id === selectedUnitId && node.type === "orgUnitNode");
  const selectedUnit = selectedNode ? activeUnitsList.find((unit) => unit.orgUnitId === selectedUnitId) : undefined;
  const selectedType = selectedUnit?.type ?? selectedUnit?.orgUnitType;
  const selectedHead = selectedUnit?.head?.displayName || selectedUnit?.head?.userDisplayName;
  const selectedSubunits = selectedUnit
    ? childrenCache.get(selectedUnit.orgUnitId)?.length ?? selectedUnit.childCount
    : undefined;
  const unitFacts = selectedUnit ? [
    { label: "Head of unit", value: selectedHead || "Unassigned" },
    { label: "Direct subunits", value: selectedSubunits },
    { label: "Reports to", value: selectedUnit.parentName },
    { label: "Cost center", value: selectedUnit.costCenterCode },
  ].filter(({ value }) => value != null && value !== "") : [];

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Organization Chart Canvas. Use arrow keys to navigate between departments, Enter or Space to open details, Plus/Minus to zoom, Zero to fit view."
      onKeyDown={handleKeyDown}
      className={cn(
        "relative w-full h-full min-h-[500px] overflow-hidden select-none outline-none focus-visible:ring-2 focus-visible:ring-primary/40 motion-reduce:transition-none [--org-chart-highlight:var(--color-blue-500)] dark:[--org-chart-highlight:var(--color-lime-300)]",
        className
      )}
    >
      {/* Screen Reader Affordance (Prompt V9 / A11y Requirement) */}
      {onSwitchToList && (
        <button
          type="button"
          onClick={onSwitchToList}
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2.5 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring focus:font-medium focus:text-xs"
        >
          Switch to accessible list view
        </button>
      )}

      {/* Top-Left Notification & Indicator Stack (16px inset per Part 4) */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-col items-start gap-2 sm:right-auto sm:max-w-[calc(100%-23rem)]">
        <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-xl border border-border/60 bg-card p-1.5 pr-2 shadow-sm sm:gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Building2 aria-hidden="true" className="size-4" />
          </span>
          <h1 className="min-w-0 truncate text-sm font-semibold tracking-tight text-card-foreground">Organization</h1>
          <Popover open={searchOpen} onOpenChange={(open) => {
            setSearchOpen(open);
            if (!open) setSearchQuery("");
          }}>
            <PopoverTrigger asChild>
              <Button type="button" variant="ghost" size="sm" aria-label="Find a unit"
                disabled={isLocked || !activeUnitsList.length}
                className="min-h-11 shrink-0 gap-2 rounded-lg text-muted-foreground sm:min-h-9">
                <Search aria-hidden="true" className="size-4" />
                <span className="hidden sm:inline">Find a unit</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" sideOffset={10}
              className="w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden p-0 motion-reduce:animate-none">
              <Command shouldFilter={false} label="Find an organization unit" className="rounded-none">
                <CommandInput placeholder="Search name, code, or head…" value={searchQuery} onValueChange={setSearchQuery} className="h-12" />
                <CommandList className="max-h-[min(22rem,55dvh)] overscroll-contain p-1.5">
                  <CommandEmpty>No matching units.</CommandEmpty>
                  {searchResults.map((unit) => (
                    <CommandItem key={unit.orgUnitId} value={unit.orgUnitId}
                      className="min-h-12 gap-2.5 rounded-md px-2.5"
                      onSelect={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                        setFocusRequest(unit.orgUnitId);
                        onSelectUnit?.(unit);
                      }}>
                      <OrgTypeIcon type={(unit.type ?? unit.orgUnitType)?.code} size="sm" className="shrink-0" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{unit.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">{[unit.code, unit.parentName].filter(Boolean).join(" · ")}</span>
                      </span>
                    </CommandItem>
                  ))}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
        {/* Scoped User Notice Banner (Part 6.2 - Calm, non-technical) */}
        {isScopedFragment && (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-background/90 backdrop-blur-md border border-border shadow-xs text-xs text-muted-foreground animate-in fade-in-50 pointer-events-auto">
            <Info className="h-4 w-4 text-primary shrink-0" />
            <span>You&apos;re seeing the parts of the organization you work with.</span>
          </div>
        )}

        {/* Custom Layout Indicator (Part 4: 12px text, --text-secondary, --surface-2 at 90%, 0.5px border, 8px radius, 6/10 padding) */}
        {hasCustomPositions && (
          <div
            onMouseEnter={() => setIsHoveringTopLeft(true)}
            onMouseLeave={() => setIsHoveringTopLeft(false)}
            className={cn(
              "flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-card/90 backdrop-blur-md border border-border/80 shadow-xs text-xs text-muted-foreground transition-opacity duration-300 pointer-events-auto select-none",
              !isHoveringTopLeft && !effectiveIsDragging && isIndicatorFaded
                ? "opacity-0 hover:opacity-100"
                : "opacity-100"
            )}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            <span className="font-medium text-foreground">Custom layout</span>
            <button
              type="button"
              onClick={handleRequestReset}
              className="ml-1 text-xs font-semibold text-primary hover:underline cursor-pointer focus:outline-none"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      {/* Loading Skeleton Tree State (Part 6.5) */}
      {isLoadingRoots && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 bg-card/80 backdrop-blur-xs space-y-6">
          <div className="flex flex-col items-center space-y-2">
            <Skeleton className="h-10 w-10 rounded-md" />
            <Skeleton className="h-4 w-48 rounded" />
          </div>

          <div className="flex items-center gap-8">
            <Skeleton className="w-[240px] h-[160px] rounded-md" />
            <Skeleton className="w-[240px] h-[160px] rounded-md" />
            <Skeleton className="w-[240px] h-[160px] rounded-md" />
          </div>

          <span className="text-xs text-muted-foreground font-medium animate-pulse">
            Loading organization chart...
          </span>
        </div>
      )}

      {/* Error State with Reason and Retry (Part 6.5) */}
      {isErrorRoots && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 bg-card space-y-3 text-center">
          <div className="h-10 w-10 rounded-md bg-destructive/10 text-destructive flex items-center justify-center">
            <RotateCw className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-foreground">
              Unable to load organization chart
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm">
              We encountered a network issue loading the organization units. Please retry.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => refetchRoots()}
            className="gap-2 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      )}

      {/* Empty State: First Run Setup (Part 6.5) */}
      {!isLoadingRoots && !isErrorRoots && effectiveRoots.length === 0 && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 bg-card space-y-4 text-center">
          <div className="h-12 w-12 rounded-md bg-primary/10 text-primary flex items-center justify-center">
            <Building2 className="h-6 w-6" />
          </div>
          <div className="space-y-1 max-w-sm">
            <h3 className="text-base font-bold text-foreground">
              Let&apos;s set up your organization
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              No departments or teams have been created yet. Add the first root entity to begin.
            </p>
          </div>
          {onAddUnit && (
            <Button size="sm" onClick={onAddUnit} className="gap-2 text-xs">
              <Plus className="h-4 w-4" />
              Add Organization
            </Button>
          )}
        </div>
      )}

      {/* Core Interactive Canvas */}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        // Viewport Virtualization & 60fps Optimization (Part 5)
        onlyRenderVisibleElements={true}
        nodesDraggable={!isLocked}
        nodeDragThreshold={4}
        panActivationKeyCode="Space"
        onNodeDragStart={handleNodeDragStart}
        onNodeDrag={handleNodeDrag}
        onNodeDragStop={handleNodeDragStop}
        nodesConnectable={false}
        elementsSelectable={true}
        zoomOnScroll={true}
        panOnScroll={false}
        panOnDrag={true}
        onPaneClick={onClearSelection}
        zoomOnPinch
        minZoom={0.2}
        maxZoom={1.5}
        fitView
        fitViewOptions={{ padding: fitPadding }}
        proOptions={{ hideAttribution: true }}
        className="bg-muted/15"
      >
        {/* Part 2 Dotted Canvas Grid: 1px dots, 24px spacing, --text-primary at 6%/12% opacity, radial edge mask, zoom scaling */}
        <DottedCanvasGrid isDragging={effectiveIsDragging} />

        {/* Minimap (Bottom-Left per Part 3.2) */}
        <MiniMap
          position="bottom-left"
          nodeColor={(n) => {
            if (n.type === "collapsedSiblingsNode") return "var(--muted)";
            return "var(--primary)";
          }}
          maskColor="rgba(0, 0, 0, 0.1)"
          className="!bottom-4 !left-4 !m-0 !rounded-md !border !border-border !bg-card/90 !backdrop-blur-md !shadow-xs !overflow-hidden hidden sm:block"
          zoomable
          pannable
        />
      </ReactFlow>

      {!isLoadingRoots && !isErrorRoots && effectiveRoots.length > 0 && (
        <div role="group" aria-label="Chart controls" className="absolute bottom-20 right-4 z-10 flex max-w-[calc(100%-1rem)] items-center xl:bottom-4 gap-0.5 rounded-xl border border-border/60 bg-card p-1.5 shadow-sm">
          {[
            { label: "Zoom out", icon: Minus, action: () => reactFlowInstance.zoomOut({ duration: reducedMotion ? 0 : 200 }) },
            { label: "Zoom in", icon: Plus, action: () => reactFlowInstance.zoomIn({ duration: reducedMotion ? 0 : 200 }) },
            { label: "Fit to view", icon: Maximize, action: () => reactFlowInstance.fitView({ padding: fitPadding, duration: reducedMotion ? 0 : 350 }) },
            {
              label: orientation === "TB" ? "Switch to horizontal layout" : "Switch to vertical layout",
              icon: orientation === "TB" ? ArrowLeftRight : ArrowUpDown,
              action: () => setOrientation(orientation === "TB" ? "LR" : "TB"),
            },
            { label: "Reset card positions", icon: RotateCw, action: handleRequestReset, disabled: !hasCustomPositions },
          ].map(({ label, icon: ControlIcon, action, disabled }, index) => (
            <React.Fragment key={index}>
              {index === 1 && <span className="w-11 text-center text-xs font-semibold tabular-nums" aria-label={`Zoom level ${zoomPercentage} percent`}>{zoomPercentage}%</span>}
              {index === 2 && <span aria-hidden="true" className="mx-1 h-5 border-l border-border" />}
              <Button type="button" variant="ghost" size="icon" onClick={action} disabled={disabled}
                aria-label={label} title={label}
                className="size-11 rounded-lg text-muted-foreground hover:text-foreground motion-safe:transition-[transform,background-color,color] motion-safe:duration-150 motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0 motion-safe:active:scale-95">
                <ControlIcon aria-hidden="true" className="size-4" />
              </Button>
            </React.Fragment>
          ))}
        </div>
      )}

      {selectedNode && selectedUnit && !isLocked && !effectiveIsDragging && (
        <aside aria-label="Selected organization unit" key={selectedUnit.orgUnitId}
          className="absolute inset-x-2 bottom-36 z-10 min-w-0 overflow-hidden rounded-xl border border-border/60 bg-card shadow-md motion-safe:animate-in motion-safe:slide-in-from-bottom-2 motion-safe:fade-in-0 motion-safe:duration-200 sm:inset-x-auto sm:bottom-auto sm:right-3 sm:top-3 sm:w-80">
          <div className="flex min-w-0 items-center gap-2.5 px-3 py-2">
            <OrgTypeIcon type={selectedType?.code} size="md" className="shrink-0" />
            <div className="min-w-0 flex-1">
              <h2 title={selectedUnit.name} className="truncate text-sm font-semibold text-foreground">{selectedUnit.name}</h2>
              <p className="truncate text-xs text-muted-foreground">{[selectedType?.name, selectedUnit.code].filter(Boolean).join(" · ")}</p>
            </div>
            <Badge tone={selectedUnit.isActive ? "success" : "neutral"} className="shrink-0">{selectedUnit.isActive ? "Active" : "Archived"}</Badge>
            {onClearSelection && <Button type="button" variant="ghost" size="icon-sm"
              className="-mr-1 size-11 shrink-0 sm:size-8" aria-label="Clear unit selection" title="Close preview" onClick={onClearSelection}>
              <X aria-hidden="true" />
            </Button>}
          </div>
          <div className="max-h-[28dvh] space-y-2.5 overflow-y-auto overscroll-contain bg-muted/20 px-3 py-3 text-xs">
            {selectedUnit.description?.trim() && (
              <p className="line-clamp-2 [overflow-wrap:anywhere] text-muted-foreground">{selectedUnit.description.trim()}</p>
            )}
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
              {unitFacts.map(({ label, value }) => <div key={label} className="min-w-0">
                <dt className="text-muted-foreground">{label}</dt>
                <dd title={String(value)} className="mt-0.5 truncate font-medium text-foreground tabular-nums">{value}</dd>
              </div>)}
            </dl>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 px-2 py-1.5">
            <Button type="button" variant="ghost" size="icon-sm" className="size-11 shrink-0 sm:size-8"
              aria-label="Center on selected unit" title="Center on selected unit" onClick={() => {
                void reactFlowInstance.setCenter(selectedNode.position.x + 140, selectedNode.position.y + 90, {
                  zoom: Math.max(0.85, reactFlowInstance.getZoom()),
                  duration: reducedMotion ? 0 : 260,
                });
              }}>
              <LocateFixed aria-hidden="true" />
            </Button>
            {onAddChild && selectedUnit.isActive && <Button type="button" variant="outline" size="sm"
              className="min-h-11 px-2 sm:min-h-8" onClick={() => onAddChild(selectedUnit)}>
              <Plus aria-hidden="true" /> Add subunit
            </Button>}
            {onOpenDetails && <Button type="button" size="sm" className="ml-auto min-h-11 px-2 sm:min-h-8" onClick={() => onOpenDetails(selectedUnit)}>
              Full details <ArrowUpRight aria-hidden="true" />
            </Button>}
          </div>
        </aside>
      )}

      {/* Confirmation Dialog when >5 cards moved per Part 4 */}
      <AlertDialog open={showConfirmReset} onOpenChange={setShowConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset card positions?</AlertDialogTitle>
            <AlertDialogDescription>
              Reset all card positions? Your arrangement will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowConfirmReset(false);
                performReset();
              }}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Reset
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/**
 * OrgChartCanvas — Interactive Top-Down / Left-Right Org Chart Canvas.
 *
 * Implements:
 * - Part 3.2: Canvas surface, orthogonal connectors, pan/zoom, minimap, presets.
 * - Part 5: 5,000-unit performance virtualisation, lazy expansion, sibling limit.
 * - Part 6.1: Horizontal layout toggle for deep hierarchies.
 * - Part 6.2: Scoped-fragment support without fake parent boxes.
 */
export function OrgChartCanvas(props: OrgChartCanvasProps) {
  return (
    <ReactFlowProvider>
      <OrgChartCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
