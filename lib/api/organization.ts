import api from './axios';
import {
  OrgUnitTypeId,
  OrgUnitSummaryDto,
  OrgUnitDetailDto,
  OrgUnitMemberDto,
  OrgUnitTreeNodeDto,
  OrgUnitTypeDto,
  AllowedParentTypeDto,
  OrgUnitManagerDto,
  OrgUnitChangeLogDto,
  ApprovalChainNodeDto,
  BudgetOwnerDto,
  CreateOrgUnitDto,
  UpdateOrgUnitDto,
  MoveOrgUnitDto,
  AssignManagerDto,
  UpdateManagerDto,
  OrgUnitListQueryDto,
  OrgUnitExportQueryDto,
  PaginatedResponse,
  ExportQueuedResponseDto,
} from '../types/organization.types';

// =============================================================================
// Organization Units API
// =============================================================================


function extractItems(resData: any): any[] {
  if (!resData) return [];
  if (Array.isArray(resData)) return resData;
  if (Array.isArray(resData.data)) return resData.data;
  if (resData.data && Array.isArray(resData.data.data)) return resData.data.data;
  if (Array.isArray(resData.items)) return resData.items;
  return [];
}

function mapUnit(u: any) {
  if (!u) return u;
  return {
    ...u,
    orgUnitId: String(u.orgUnitId),
    parentOrgUnitId: u.parentId ? String(u.parentId) : null,
    code: u.orgCode || u.code,
    name: u.orgName || u.name,
    orgUnitTypeId: u.orgUnitType?.unitTypeId || u.unitTypeId,
    type: u.orgUnitType ? {
      orgUnitTypeId: u.orgUnitType.unitTypeId,
      code: u.orgUnitType.orgUnitCode,
      name: u.orgUnitType.orgUnitName,
      canonicalLevel: u.orgUnitType.level,
    } : undefined,
    children: Array.isArray(u.children) ? u.children.map(mapUnit) : [],
  };
}

export const orgUnitsApi = {
  /**
   * Retrieves paginated, scope-filtered organization units list.
   */
  getUnits: async (query?: OrgUnitListQueryDto, signal?: AbortSignal): Promise<PaginatedResponse<OrgUnitSummaryDto>> => {
    const response = await api.get('/organization/units', { params: query, signal });
    const raw = response.data;
    const items = extractItems(raw);
    const meta = typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    return {
      ...meta,
      data: items.map(mapUnit),
      total: meta.total ?? items.length,
      page: meta.page ?? 1,
      pageSize: meta.pageSize ?? items.length,
      totalPages: meta.totalPages ?? 1,
    };
  },

  /**
   * Preview employee transfer effects (copies, ending roles, head positions, tasks to review).
   */
  getTransferPreview: async (employeeId: string, targetUnitId: string) => {
    const response = await api.get('/organization/units/transfer-preview', {
      params: { employeeId, targetUnitId },
    });
    return response.data?.data || response.data;
  },

  /**
   * Retrieves full visible organization hierarchy as a nested tree.
   */
  getTree: async (): Promise<OrgUnitTreeNodeDto[]> => {
    const response = await api.get('/organization/units/tree');
    return extractItems(response.data).map(mapUnit);
  },

  /**
   * Retrieves single organization unit details including breadcrumbs and head.
   */
  getUnitById: async (id: string): Promise<OrgUnitDetailDto> => {
    const response = await api.get(`/organization/units/${id}`);
    const raw = response.data;
    const item = raw && typeof raw === 'object' && 'data' in raw && !Array.isArray(raw.data) ? raw.data : raw;
    return mapUnit(item);
  },

  /**
   * Retrieves direct children of an organization unit for lazy loading.
   */
  getChildren: async (id: string): Promise<OrgUnitSummaryDto[]> => {
    const response = await api.get(`/organization/units/${id}/children`);
    return extractItems(response.data).map(mapUnit);
  },

  /**
   * Retrieves assigned staff and members of an organization unit.
   */
  getMembers: async (id: string): Promise<OrgUnitMemberDto[]> => {
    const response = await api.get(`/organization/units/${id}/members`);
    return extractItems(response.data);
  },

  /**
   * Retrieves ancestor chain ordered from root down to parent.
   */
  getAncestors: async (id: string): Promise<OrgUnitSummaryDto[]> => {
    const response = await api.get(`/organization/units/${id}/ancestors`);
    return extractItems(response.data).map(mapUnit);
  },

  /**
   * Retrieves all flat descendants of an organization unit.
   */
  getDescendants: async (id: string): Promise<OrgUnitSummaryDto[]> => {
    const response = await api.get(`/organization/units/${id}/descendants`);
    return extractItems(response.data).map(mapUnit);
  },

  /**
   * Retrieves paginated change log history for an organization unit.
   */
  getChangeLog: async (
    id: string,
    page = 1,
    pageSize = 20,
  ): Promise<PaginatedResponse<OrgUnitChangeLogDto>> => {
    const response = await api.get(`/organization/units/${id}/change-log`, {
      params: { page, pageSize },
    });
    return response.data;
  },

  /**
   * Creates a new organization unit.
   */
  createUnit: async (dto: CreateOrgUnitDto): Promise<OrgUnitDetailDto> => {
    // Map frontend DTO to backend DTO
    const backendDto = {
      unitTypeId: dto.orgUnitTypeId,
      parentId: dto.parentOrgUnitId || null,
      orgCode: dto.code,
      orgName: dto.name,
      costCenterCode: dto.costCenterCode,
      isActive: true,
    };
    const response = await api.post('/organization/units', backendDto);
    return response.data;
  },

  /**
   * Updates attributes of an organization unit (never reparents).
   */
  updateUnit: async (id: string, dto: UpdateOrgUnitDto): Promise<OrgUnitDetailDto> => {
    const backendDto = {
      orgName: dto.name,
      orgCode: dto.code,
      costCenterCode: dto.costCenterCode,
    };
    const response = await api.patch(`/organization/units/${id}`, backendDto);
    return mapUnit(response.data);
  },

  /**
   * Reparents an organization unit and its entire subtree.
   */
  moveUnit: async (id: string, dto: MoveOrgUnitDto): Promise<OrgUnitDetailDto> => {
    const backendDto = {
      newParentId: dto.newParentOrgUnitId || null,
      reason: dto.reason,
    };
    const response = await api.post(`/organization/units/${id}/move`, backendDto);
    return mapUnit(response.data);
  },

  /**
   * Activates an organization unit.
   */
  activateUnit: async (id: string): Promise<OrgUnitDetailDto> => {
    const response = await api.post(`/organization/units/${id}/activate`, {});
    return response.data;
  },

  /**
   * Deactivates an organization unit with optional effectiveTo date.
   */
  deactivateUnit: async (id: string, effectiveTo?: string): Promise<OrgUnitDetailDto> => {
    const response = await api.post(`/organization/units/${id}/deactivate`, { effectiveTo });
    return response.data;
  },

  /**
   * Soft deletes an organization unit.
   */
  deleteUnit: async (id: string): Promise<void> => {
    await api.delete(`/organization/units/${id}`);
  },

  /**
   * Exports organization units to Excel (.xlsx) or returns queue info for large datasets.
   */
  exportUnits: async (
    query?: OrgUnitExportQueryDto,
  ): Promise<{ data: Blob; filename: string } | ExportQueuedResponseDto> => {
    const response = await api.get('/organization/units/export', {
      params: query,
      responseType: 'blob',
    });

    const contentType = String(response.headers['content-type'] || '');
    if (contentType.includes('application/json')) {
      // Parse blob as JSON for queued response
      const text = await (response.data as Blob).text();
      return JSON.parse(text) as ExportQueuedResponseDto;
    }

    // Extract filename from header or fallback
    let filename = `organization_units_export_${new Date().toISOString().split('T')[0]}.xlsx`;
    const disposition = String(response.headers['content-disposition'] || '');
    if (disposition && disposition.includes('filename=')) {
      const match = disposition.match(/filename="?([^";]+)"?/);
      if (match && match[1]) {
        filename = match[1];
      }
    }

    return { data: response.data as Blob, filename };
  },
};

// =============================================================================
// Organization Unit Types API
// =============================================================================

export const orgUnitTypesApi = {
  /**
   * Retrieves all unit types with hierarchy rules.
   */
  getTypes: async (): Promise<OrgUnitTypeDto[]> => {
    const response = await api.get('/organization/unit-types');
    const rawTypes = extractItems(response.data);
    const parentsList = await Promise.all(
      rawTypes.map((t: any) => {
        const typeId = t.unitTypeId || t.orgUnitTypeId;
        return api
          .get(`/organization/unit-types/${typeId}/allowed-parents`)
          .then((res) => extractItems(res.data).map((p: any) => p.unitTypeId || p.orgUnitTypeId))
          .catch(() => [] as OrgUnitTypeId[]);
      }),
    );

    const allowedParentsById = new Map<string, OrgUnitTypeId[]>();
    const allowedChildrenById = new Map<string, OrgUnitTypeId[]>();
    rawTypes.forEach((t: any, idx: number) => {
      const childId = String(t.unitTypeId || t.orgUnitTypeId);
      const parents = parentsList[idx] ?? [];
      allowedParentsById.set(childId, parents);
      for (const pid of parents) {
        const key = String(pid);
        const children = allowedChildrenById.get(key) ?? [];
        children.push(t.unitTypeId || t.orgUnitTypeId);
        allowedChildrenById.set(key, children);
      }
    });

    return rawTypes.map((t: any) => {
      const typeId = t.unitTypeId || t.orgUnitTypeId;
      const allowedParentTypeIds = allowedParentsById.get(String(typeId)) ?? [];
      const allowedChildTypeIds = allowedChildrenById.get(String(typeId)) ?? [];
      return {
        orgUnitTypeId: typeId,
        code: t.orgUnitCode || t.code,
        name: t.orgUnitName || t.name,
        canonicalLevel: t.level || t.canonicalLevel,
        scopeLevelCode: t.orgUnitCode || t.scopeLevelCode,
        allowsBudget: !!t.allowsBudget,
        allowsRequisition: !!t.allowsRequisition,
        allowsManager: true,
        isRootType: allowedParentTypeIds.length === 0,
        sortOrder: t.level || t.canonicalLevel,
        isActive: !!t.isActive,
        allowedParentTypeIds,
        allowedChildTypeIds,
      };
    });
  },

  /**
   * Retrieves allowed parent types for a given unit type to drive creation UI.
   */
  getAllowedParents: async (typeId: OrgUnitTypeId): Promise<AllowedParentTypeDto[]> => {
    const response = await api.get(`/organization/unit-types/${typeId}/allowed-parents`);
    return extractItems(response.data).map((t: any) => ({
      orgUnitTypeId: t.unitTypeId || t.orgUnitTypeId,
      code: t.orgUnitCode || t.code,
      name: t.orgUnitName || t.name,
      canonicalLevel: t.level || t.canonicalLevel,
    }));
  },
};

// =============================================================================
// Organization Managers API
// =============================================================================

export const orgManagersApi = {
  /**
   * Retrieves historical and active manager assignments for a unit.
   */
  getManagers: async (unitId: string): Promise<OrgUnitManagerDto[]> => {
    const response = await api.get(`/organization/units/${unitId}/managers`);
    return response.data;
  },

  /**
   * Retrieves current primary head manager for a unit.
   */
  getCurrentHead: async (unitId: string): Promise<OrgUnitManagerDto | null> => {
    const response = await api.get(`/organization/units/${unitId}/managers/current`);
    return response.data;
  },

  /**
   * Assigns a manager to an organization unit.
   */
  assignManager: async (unitId: string, dto: AssignManagerDto): Promise<OrgUnitManagerDto> => {
    const response = await api.post(`/organization/units/${unitId}/managers`, dto);
    return response.data;
  },

  /**
   * Updates manager assignment tenure or primary status.
   */
  updateManager: async (managerId: string, dto: UpdateManagerDto): Promise<OrgUnitManagerDto> => {
    const response = await api.patch(`/organization/managers/${managerId}`, dto);
    return response.data;
  },

  /**
   * Removes a manager assignment.
   */
  removeManager: async (managerId: string): Promise<void> => {
    await api.delete(`/organization/managers/${managerId}`);
  },

  /**
   * Retrieves all organization units managed by a user.
   */
  getUserManagedUnits: async (userId: string): Promise<OrgUnitSummaryDto[]> => {
    const response = await api.get(`/organization/users/${userId}/managed-units`);
    return (response.data || []).map(mapUnit);
  },
};

// =============================================================================
// Workflow Resolution Helpers API
// =============================================================================

export const orgResolutionApi = {
  /**
   * Resolves multi-tier approval chain walking up the closure hierarchy.
   */
  getApprovalChain: async (unitId: string): Promise<ApprovalChainNodeDto[]> => {
    const response = await api.get(`/organization/units/${unitId}/approval-chain`);
    return response.data;
  },

  /**
   * Resolves nearest ancestor unit with budget authority.
   */
  getBudgetOwner: async (unitId: string): Promise<BudgetOwnerDto | null> => {
    const response = await api.get(`/organization/units/${unitId}/budget-owner`);
    return response.data;
  },

  /**
   * Retrieves list of org unit IDs within caller's scope.
   */
  getVisibleUnits: async (): Promise<string[]> => {
    const response = await api.get('/organization/me/visible-units');
    return response.data;
  },
};

export const organizationApi = orgUnitsApi;

