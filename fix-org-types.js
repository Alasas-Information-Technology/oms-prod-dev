const fs = require('fs');
const path = require('path');

const file = '/Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/lib/api/organization.ts';
let code = fs.readFileSync(file, 'utf8');

code = code.replace(
`  getTypes: async (): Promise<OrgUnitTypeDto[]> => {
    const response = await api.get('/organization/unit-types');
    return response.data;
  },`,
`  getTypes: async (): Promise<OrgUnitTypeDto[]> => {
    const response = await api.get('/organization/unit-types');
    return (response.data || []).map((t: any) => ({
      orgUnitTypeId: t.unitTypeId || t.orgUnitTypeId,
      code: t.orgUnitCode || t.code,
      name: t.orgUnitName || t.name,
      canonicalLevel: t.level || t.canonicalLevel,
      scopeLevelCode: t.orgUnitCode || t.scopeLevelCode,
      allowsBudget: !!t.allowsBudget,
      allowsRequisition: !!t.allowsRequisition,
      allowsManager: true,
      isRootType: t.level === 1 || t.canonicalLevel === 1,
      sortOrder: t.level || t.canonicalLevel,
      isActive: !!t.isActive,
    }));
  },`
);

code = code.replace(
`  getAllowedParents: async (typeId: number): Promise<AllowedParentTypeDto[]> => {
    const response = await api.get(\`/organization/unit-types/\${typeId}/allowed-parents\`);
    return response.data;
  },`,
`  getAllowedParents: async (typeId: number): Promise<AllowedParentTypeDto[]> => {
    const response = await api.get(\`/organization/unit-types/\${typeId}/allowed-parents\`);
    return (response.data || []).map((t: any) => ({
      orgUnitTypeId: t.unitTypeId || t.orgUnitTypeId,
      code: t.orgUnitCode || t.code,
      name: t.orgUnitName || t.name,
      canonicalLevel: t.level || t.canonicalLevel,
    }));
  },`
);

code = code.replace(
`  createUnit: async (dto: CreateOrgUnitDto): Promise<OrgUnitDetailDto> => {
    const response = await api.post('/organization/units', dto);
    return response.data;
  },`,
`  createUnit: async (dto: CreateOrgUnitDto): Promise<OrgUnitDetailDto> => {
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
  },`
);

fs.writeFileSync(file, code);
console.log('Fixed organization.ts mapping');
