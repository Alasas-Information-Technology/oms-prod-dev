import { useOrgUnitTree } from "@/hooks/useOrganization";
import type { OrgUnitSummaryDto, OrgUnitTreeNodeDto } from "@/lib/types/organization.types";

function flattenDirectory(tree: OrgUnitTreeNodeDto[]) {
  const units: OrgUnitSummaryDto[] = [];
  const visit = (nodes: OrgUnitTreeNodeDto[], parentName: string | undefined, depth: number) => {
    for (const { children, ...unit } of nodes) {
      units.push({ ...unit, parentName: unit.parentName ?? parentName, depth, childCount: children.length });
      visit(children, unit.name, depth + 1);
    }
  };
  visit(tree, undefined, 0);
  return units;
}

export function useOrganizationDirectory() {
  return useOrgUnitTree({ select: flattenDirectory });
}

export function indexUnitChildren(units: OrgUnitSummaryDto[]) {
  const children = new Map<string, OrgUnitSummaryDto[]>();
  for (const unit of units) {
    if (!unit.parentOrgUnitId) continue;
    const siblings = children.get(unit.parentOrgUnitId) ?? [];
    siblings.push(unit);
    children.set(unit.parentOrgUnitId, siblings);
  }
  return children;
}
