const fs = require('fs');
const path = require('path');

const file = '/Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/lib/api/organization.ts';
let code = fs.readFileSync(file, 'utf8');

code = code.replace(
`  getUserManagedUnits: async (userId: string): Promise<OrgUnitSummaryDto[]> => {
    const response = await api.get(\`/organization/users/\${userId}/managed-units\`);
    return response.data;
  },`,
`  getUserManagedUnits: async (userId: string): Promise<OrgUnitSummaryDto[]> => {
    const response = await api.get(\`/organization/users/\${userId}/managed-units\`);
    return (response.data || []).map(mapUnit);
  },`
);

fs.writeFileSync(file, code);
console.log('Fixed manager units mapping');
