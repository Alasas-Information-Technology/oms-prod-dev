const fs = require('fs');
const path = require('path');

const file = '/Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/lib/api/organization.ts';
let code = fs.readFileSync(file, 'utf8');

code = code.replace(
`  getChildren: async (id: string): Promise<OrgUnitSummaryDto[]> => {
    const response = await api.get(\`/organization/units/\${id}/children\`);
    return response.data;
  },`,
`  getChildren: async (id: string): Promise<OrgUnitSummaryDto[]> => {
    const response = await api.get(\`/organization/units/\${id}/children\`);
    return (response.data || []).map(mapUnit);
  },`
);

code = code.replace(
`  getAncestors: async (id: string): Promise<OrgUnitSummaryDto[]> => {
    const response = await api.get(\`/organization/units/\${id}/ancestors\`);
    return response.data;
  },`,
`  getAncestors: async (id: string): Promise<OrgUnitSummaryDto[]> => {
    const response = await api.get(\`/organization/units/\${id}/ancestors\`);
    return (response.data || []).map(mapUnit);
  },`
);

code = code.replace(
`  getDescendants: async (id: string): Promise<OrgUnitSummaryDto[]> => {
    const response = await api.get(\`/organization/units/\${id}/descendants\`);
    return response.data;
  },`,
`  getDescendants: async (id: string): Promise<OrgUnitSummaryDto[]> => {
    const response = await api.get(\`/organization/units/\${id}/descendants\`);
    return (response.data || []).map(mapUnit);
  },`
);

code = code.replace(
`  updateUnit: async (id: string, dto: UpdateOrgUnitDto): Promise<OrgUnitDetailDto> => {
    const response = await api.patch(\`/organization/units/\${id}\`, dto);
    return response.data;
  },`,
`  updateUnit: async (id: string, dto: UpdateOrgUnitDto): Promise<OrgUnitDetailDto> => {
    const backendDto = {
      orgName: dto.name,
      orgCode: dto.code,
      costCenterCode: dto.costCenterCode,
    };
    const response = await api.patch(\`/organization/units/\${id}\`, backendDto);
    return mapUnit(response.data);
  },`
);

code = code.replace(
`  moveUnit: async (id: string, dto: MoveOrgUnitDto): Promise<OrgUnitDetailDto> => {
    const response = await api.post(\`/organization/units/\${id}/move\`, dto);
    return response.data;
  },`,
`  moveUnit: async (id: string, dto: MoveOrgUnitDto): Promise<OrgUnitDetailDto> => {
    const backendDto = {
      newParentId: dto.newParentOrgUnitId || null,
      reason: dto.reason,
    };
    const response = await api.post(\`/organization/units/\${id}/move\`, backendDto);
    return mapUnit(response.data);
  },`
);

fs.writeFileSync(file, code);
console.log('Fixed rest of organization mappings');
