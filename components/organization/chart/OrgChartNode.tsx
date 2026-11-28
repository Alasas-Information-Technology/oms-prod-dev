"use client";

import { Handle, Position, NodeProps, Node } from "@xyflow/react";
import { OrgUnitCard } from "@/components/organization/OrgUnitCard";
import { OrgUnitSummaryDto, OrgUnitEntity } from "@/lib/types/organization.types";
import { cn } from "@/lib/utils";

export interface OrgChartNodeData {
  unit: OrgUnitSummaryDto | OrgUnitEntity;
  isSelected?: boolean;
  isExpanded?: boolean;
  isDraggingNode?: boolean;
  childCount?: number;
  orientation?: "TB" | "LR";
  onSelectUnit?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onOpenDetails?: (unit: OrgUnitSummaryDto | OrgUnitEntity) => void;
  onToggleExpand?: (unitId: string) => void;
  [key: string]: unknown;
}

export type OrgChartNodeType = Node<OrgChartNodeData, "orgUnitNode">;

/**
 * OrgChartNode — Custom React Flow Node rendering OrgUnitCard.
 *
 * Implements:
 * - Direct Handle anchoring for orthogonal connector lines.
 * - Dynamic Handle positioning based on vertical (TB) vs horizontal (LR) orientation.
 * - Whole card is drag handle (cursor: grab / grabbing).
 * - Lift shadow and scale(1.02) during drag per Part 3.2.
 * - Seamless keyboard and mouse interaction delegation.
 */
export function OrgChartNode({ data, sourcePosition, targetPosition, dragging }: NodeProps<OrgChartNodeType>) {
  const {
    unit,
    isSelected = false,
    isExpanded = false,
    isDraggingNode = false,
    childCount,
    orientation = "TB",
    onSelectUnit,
    onOpenDetails,
    onToggleExpand,
  } = (data || {}) as OrgChartNodeData;

  const isVertical = orientation === "TB";
  const targetPos = targetPosition || (isVertical ? Position.Top : Position.Left);
  const sourcePos = sourcePosition || (isVertical ? Position.Bottom : Position.Right);
  const isActivelyDragged = dragging || isDraggingNode;

  if (!unit) return null;

  // Extract type code and name
  const typeCode = unit.type?.code || unit.orgUnitType?.code || "DEPARTMENT";
  const typeName = unit.type?.name || unit.orgUnitType?.name || "Department";
  const headName = unit.head?.displayName || unit.head?.userDisplayName || null;

  return (
    <div
      className={cn(
        "relative cursor-grab active:cursor-grabbing motion-safe:transition-transform motion-safe:duration-150",
        isActivelyDragged && "cursor-grabbing motion-safe:scale-[1.02]"
      )}
      onClick={(e) => {
        e.stopPropagation();
        onSelectUnit?.(unit);
      }}
      onDoubleClick={(e) => {
        if (e.target instanceof Element && e.target.closest("button")) return;
        e.stopPropagation();
        onOpenDetails?.(unit);
      }}
    >
      {/* Target Handle (incoming connection from parent) */}
      <Handle
        type="target"
        position={targetPos}
        className={cn("!pointer-events-none !size-2 !border-2 !border-card !bg-muted-foreground",
          isSelected && "!bg-[color:var(--org-chart-highlight)]", !unit.parentOrgUnitId && "!opacity-0")}
      />

      {/* Presentation Card */}
      <OrgUnitCard
        code={unit.code}
        name={unit.name}
        nameAr={unit.nameAr}
        typeCode={typeCode}
        typeName={typeName}
        headName={headName}
        costCenterCode={unit.costCenterCode}
        childCount={childCount}
        isSelected={isSelected}
        isExpanded={isExpanded}
        isArchived={!unit.isActive}
        onOpenDetails={(e) => {
          e?.stopPropagation();
          onOpenDetails?.(unit);
        }}
        onToggleExpand={(e) => {
          e?.stopPropagation();
          onToggleExpand?.(unit.orgUnitId);
        }}
      />

      {/* Source Handle (outgoing connection to children) */}
      <Handle
        type="source"
        position={sourcePos}
        className={cn("!pointer-events-none !size-2 !border-2 !border-card !bg-muted-foreground",
          isSelected && "!bg-[color:var(--org-chart-highlight)]", !childCount && "!opacity-0")}
      />
    </div>
  );
}
