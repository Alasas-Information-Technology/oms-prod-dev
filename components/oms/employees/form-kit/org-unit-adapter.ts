/**
 * Org Unit Adapter
 * Maps OrgUnitPicker values to existing text fields until backend org_unit_id is live
 * As specified in the requirements
 */

export interface OrgUnitMapping {
  businessUnit: string;
  department: string;
  section: string;
  costCenter: string;
}

export function mapOrgUnitToFields(orgUnit: string | null | undefined, unit?: any): OrgUnitMapping {
  if (!orgUnit) {
    return {
      businessUnit: "",
      department: "",
      section: "",
      costCenter: "",
    };
  }

  // For now, write to existing text fields
  // This will be replaced when backend org_unit_id is live
  const businessUnit = unit?.name || orgUnit;
  
  return {
    businessUnit,
    department: businessUnit,
    section: unit ? `${unit.parentId ? "Parent > " : ""}${businessUnit}` : businessUnit,
    costCenter: unit?.costCenter || "",
  };
}

export function getOrgUnitPath(orgUnit: string, units: any[]): string {
  // Find unit in tree and build path
  const findPath = (id: string, tree: any[], currentPath: string[] = []): string[] | null => {
    for (const node of tree) {
      if (node.id === id) {
        return [...currentPath, node.name];
      }
      if (node.children) {
        const result = findPath(id, node.children, [...currentPath, node.name]);
        if (result) return result;
      }
    }
    return null;
  };
  
  const path = findPath(orgUnit, units);
  return path ? path.join(" › ") : orgUnit;
}
