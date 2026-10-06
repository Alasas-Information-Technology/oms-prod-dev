const fs = require('fs');
const path = require('path');

const file = '/Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/lib/api/organization.ts';
let code = fs.readFileSync(file, 'utf8');

const mapUnit = `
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
`;

if (!code.includes('function mapUnit')) {
  code = code.replace(`export const orgUnitsApi = {`, mapUnit + `\nexport const orgUnitsApi = {`);
}

code = code.replace(
`  getUnits: async (query?: OrgUnitListQueryDto): Promise<PaginatedResponse<OrgUnitSummaryDto>> => {
    const response = await api.get('/organization/units', { params: query });
    return response.data;
  },`,
`  getUnits: async (query?: OrgUnitListQueryDto): Promise<PaginatedResponse<OrgUnitSummaryDto>> => {
    const response = await api.get('/organization/units', { params: query });
    return {
      ...response.data,
      data: (response.data.data || []).map(mapUnit)
    };
  },`
);

code = code.replace(
`  getTree: async (): Promise<OrgUnitTreeNodeDto[]> => {
    const response = await api.get('/organization/units/tree');
    return response.data;
  },`,
`  getTree: async (): Promise<OrgUnitTreeNodeDto[]> => {
    const response = await api.get('/organization/units/tree');
    return (response.data || []).map(mapUnit);
  },`
);

code = code.replace(
`  getUnitById: async (id: string): Promise<OrgUnitDetailDto> => {
    const response = await api.get(\`/organization/units/\${id}\`);
    return response.data;
  },`,
`  getUnitById: async (id: string): Promise<OrgUnitDetailDto> => {
    const response = await api.get(\`/organization/units/\${id}\`);
    return mapUnit(response.data);
  },`
);

fs.writeFileSync(file, code);
console.log('Fixed more organization mapping');
