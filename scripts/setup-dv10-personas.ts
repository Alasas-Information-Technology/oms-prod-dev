/**
 * Setup script for DV10 Real Logins & DB Role Mapping
 * Follows Task 1:
 * - Admin credentials from env vars (E2E_ADMIN_USER, E2E_ADMIN_PASSWORD)
 * - DV-prefixed users created through real user & role management REST APIs
 * - Invitation accepted with real password via public invitation endpoint
 * - Roles & org scopes assigned via real admin APIs
 * - Each persona logs in via POST /api/v1/auth/login and receives real DB permissions
 */

const API_BASE = process.env.API_BASE || 'http://localhost:4000/api/v1';
const ADMIN_USER = process.env.E2E_ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.E2E_ADMIN_PASSWORD || 'Admin@123';
const DEFAULT_PASSWORD = process.env.E2E_DV_PASSWORD || 'Demo@2026!';

// Org units
const SCOPE_IN_UNIT = 'A1000000-0000-0000-0000-000000000004'; // ZZ_E2E Digital Section (where DV employees are seeded)
const SCOPE_DISJOINT_UNIT = '7D1D1BA7-755D-5D96-B17D-F34E3C2D476D'; // DAFZ Accounts Receivables & Collections (disjoint)

interface PersonaSpec {
  username: string;
  email: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  roleCode: string;
  scopeUnitId?: string;
}

const PERSONAS: PersonaSpec[] = [
  {
    username: 'dv_hr_admin',
    email: 'dv_hr_admin@diez.ae',
    employeeId: 'EMP-DV-HR',
    firstName: 'DV-HR',
    lastName: 'Admin',
    roleCode: 'HR',
    scopeUnitId: SCOPE_IN_UNIT,
  },
  {
    username: 'dv_line_manager',
    email: 'dv_line_manager@diez.ae',
    employeeId: 'EMP-DV-LM',
    firstName: 'DV-Line',
    lastName: 'Manager',
    roleCode: 'LINE_MANAGER',
    scopeUnitId: SCOPE_IN_UNIT,
  },
  {
    username: 'dv_low_privilege',
    email: 'dv_low_privilege@diez.ae',
    employeeId: 'EMP-DV-LOW',
    firstName: 'DV-Low',
    lastName: 'Privilege',
    roleCode: 'REQUESTOR',
    scopeUnitId: SCOPE_IN_UNIT,
  },
  {
    username: 'dv_no_access',
    email: 'dv_no_access@diez.ae',
    employeeId: 'EMP-DV-NONE',
    firstName: 'DV-No',
    lastName: 'Access',
    roleCode: 'LINE_MANAGER',
    scopeUnitId: SCOPE_DISJOINT_UNIT,
  },
];

async function api(path: string, options: RequestInit = {}): Promise<any> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errorMsg = body?.message || body?.error || res.statusText;
    const err: any = new Error(`HTTP ${res.status} on ${path}: ${JSON.stringify(errorMsg)}`);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

export async function setupPersonas() {
  console.log('=== Step 1: Admin Login ===');
  const adminLogin = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      username: ADMIN_USER,
      password: ADMIN_PASS,
      confirmRevokeOldest: true,
    }),
  });
  const adminToken = adminLogin.data.accessToken;
  console.log(`Admin authenticated successfully: userId=${adminLogin.data.user?.userId}`);

  // Get roles
  const rolesRes = await api('/authorization/roles', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const rolesList: any[] = rolesRes.data || [];
  const roleMap = new Map<string, string>();
  for (const r of rolesList) {
    roleMap.set(r.roleCode, r.roleId);
  }
  console.log(`Loaded ${roleMap.size} roles from system.`);

  // Get existing users
  const usersRes = await api('/authorization/users?limit=100', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const existingUsers: any[] = usersRes.data?.items || [];
  const existingUserMap = new Map<string, any>();
  for (const u of existingUsers) {
    existingUserMap.set(u.username, u);
  }

  const results: Record<string, any> = {};

  for (const spec of PERSONAS) {
    console.log(`\n--- Configuring Persona: ${spec.username} ---`);
    let userId: string | undefined;
    let inviteToken: string | undefined;

    // Check if user exists by search
    const searchRes = await api(`/authorization/users?search=${encodeURIComponent(spec.username)}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    }).catch(() => null);

    const match = (searchRes?.data?.items || []).find(
      (u: any) => u.username?.toLowerCase() === spec.username.toLowerCase() || u.email?.toLowerCase() === spec.email.toLowerCase()
    );

    if (match) {
      userId = match.userId;
      console.log(`User ${spec.username} found in system: userId=${userId}`);
    } else {
      console.log(`Creating user ${spec.username}...`);
      try {
        const createRes = await api('/authorization/users', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
          body: JSON.stringify({
            username: spec.username,
            email: spec.email,
            employeeId: spec.employeeId,
            userType: 'INTERNAL',
            firstName: spec.firstName,
            lastName: spec.lastName,
            orgUnitId: spec.scopeUnitId,
          }),
        });
        userId = createRes.data?.user?.userId || createRes.data?.userId;
        inviteToken = createRes.data?.invitationToken;
        console.log(`User created: userId=${userId}, rawToken=${inviteToken ? 'yes' : 'none'}`);
      } catch (err: any) {
        if (err.status === 409) {
          // Find via search again or list
          const fallback = await api(`/authorization/users?limit=100`, {
            headers: { Authorization: `Bearer ${adminToken}` },
          });
          const found = (fallback?.data?.items || []).find(
            (u: any) => u.email?.toLowerCase() === spec.email.toLowerCase()
          );
          if (found) {
            userId = found.userId;
            console.log(`Recovered existing userId for ${spec.username}: ${userId}`);
          } else {
            throw err;
          }
        } else {
          throw err;
        }
      }
    }

    if (!userId) {
      throw new Error(`Failed to resolve userId for ${spec.username}`);
    }

    // If we need to set/reset password
    if (inviteToken) {
      console.log(`Accepting invitation token for ${spec.username}...`);
      await api(`/authorization/invitations/${inviteToken}/accept`, {
        method: 'POST',
        body: JSON.stringify({ password: DEFAULT_PASSWORD }),
      });
      console.log(`Password set for ${spec.username}`);
    } else {
      // Try logging in to see if password works
      try {
        await api('/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            username: spec.username,
            password: DEFAULT_PASSWORD,
            confirmRevokeOldest: true,
          }),
        });
        console.log(`Password verified for ${spec.username}`);
      } catch (err: any) {
        console.log(`Resetting password for ${spec.username}...`);
        const resetRes = await api(`/authorization/users/${userId}/reset-password`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        const resetToken = resetRes.data?.rawToken;
        if (resetToken) {
          await api(`/authorization/invitations/${resetToken}/accept`, {
            method: 'POST',
            body: JSON.stringify({ password: DEFAULT_PASSWORD }),
          });
          console.log(`Reset password accepted for ${spec.username}`);
        }
      }
    }

    // Role assignment
    const targetRoleId = roleMap.get(spec.roleCode);
    if (targetRoleId) {
      try {
        await api(`/authorization/users/${userId}/roles`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
          body: JSON.stringify({ roleId: targetRoleId }),
        });
        console.log(`Assigned role ${spec.roleCode} (${targetRoleId}) to ${spec.username}`);
      } catch (e: any) {
        console.log(`Role assignment response for ${spec.username}: ${e.message}`);
      }
    }

    // Org scope assignment
    if (spec.scopeUnitId) {
      try {
        await api(`/authorization/users/${userId}/scopes`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
          body: JSON.stringify({ orgUnitId: spec.scopeUnitId }),
        });
        console.log(`Assigned org scope ${spec.scopeUnitId} to ${spec.username}`);
      } catch (e: any) {
        console.log(`Scope assignment response for ${spec.username}: ${e.message}`);
      }
    }

    // Log in as persona through REAL login endpoint
    console.log(`Logging in as ${spec.username} via POST /api/v1/auth/login...`);
    const loginResult = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: spec.username,
        password: DEFAULT_PASSWORD,
        confirmRevokeOldest: true,
      }),
    });

    const userData = loginResult.data.user;
    results[spec.username] = {
      userId: userData.userId,
      username: userData.username,
      roles: userData.roles,
      permissions: userData.permissions,
      scopes: userData.scopes,
      token: loginResult.data.accessToken,
    };

    console.log(`[LOGIN SUCCESS] ${spec.username}:`);
    console.log(`  Roles:`, userData.roles);
    console.log(`  Permissions returned from DB (${userData.permissions?.length}):`, userData.permissions);
  }

  // Task 1(d): Control check for dv_no_access
  console.log('\n=== Task 1(d): Control Check for dv_no_access ===');
  const noAccessToken = results['dv_no_access'].token;

  // 1. Check out-of-scope employee (DV-EMP-17)
  let outOfScopeStatus: number | null = null;
  try {
    await api('/workforce/employees/DV-EMP-17', {
      headers: { Authorization: `Bearer ${noAccessToken}` },
    });
    outOfScopeStatus = 200;
  } catch (err: any) {
    outOfScopeStatus = err.status || 404;
  }
  console.log(`dv_no_access accessing out-of-scope employee DV-EMP-17: HTTP ${outOfScopeStatus} (Expected: 404/403)`);

  // 2. Control: check employee in own unit
  // First find or seed an employee in SCOPE_DISJOINT_UNIT
  console.log(`Searching or creating employee in disjoint unit ${SCOPE_DISJOINT_UNIT}...`);
  const inUnitEmpRes = await api('/workforce/employees', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      employeeCode: 'DV-EMP-DAFZ01',
      offerLetterReference: 'OL-DV-EMP-DAFZ01',
      firstName: 'DV-Control',
      lastName: 'InScopeDAFZ',
      joiningDate: '2026-01-15',
      employmentType: 'PERMANENT',
      employmentStatus: 'ACTIVE',
      orgUnitId: SCOPE_DISJOINT_UNIT,
      isInternational: false,
      dateOfBirth: '1992-06-15',
      nationality: 'ARE',
      gender: 'MALE',
      designationId: '77D24AA2-6EB1-44C6-9691-9F7CBDB78C4E',
      gradeId: '29CB18CC-AAB8-4291-9EED-F28BA2FFA5D1',
      isOutsourced: false,
      vendorId: null,
      workArrangement: 'ONSITE',
      contractEndDate: null,
      presentAddress: {
        flatNumber: '101',
        buildingName: 'Tower DAFZ',
        streetName: 'Airport Freezone',
        poBox: '12345',
        postalCode: '00000',
        country: 'UAE',
        city: 'Dubai',
        fullAddress: 'Tower DAFZ 101, Dubai',
        emailAddress: 'dv_control_dafz@diez.ae',
        residencePhone: null,
        mobileNumber: '+971501112233',
      },
      contact: {
        workEmail: 'dv_control_dafz@diez.ae',
        mobileNumber: '+971501112233',
      },
    }),
  }).catch((e: any) => {
    console.log('Error creating DAFZ employee:', e.message);
    return null;
  });

  let controlEmpId = inUnitEmpRes?.data?.id || inUnitEmpRes?.data?.employeeId;
  if (!controlEmpId) {
    // Check if DV-EMP-DAFZ01 already exists
    const lookup = await api('/workforce/employees/DV-EMP-DAFZ01', {
      headers: { Authorization: `Bearer ${adminToken}` },
    }).catch(() => null);
    controlEmpId = lookup?.data?.id || lookup?.data?.employeeId || 'DV-EMP-DAFZ01';
  }

  let inScopeStatus: number | null = null;
  try {
    const inScopeRes = await api(`/workforce/employees/${controlEmpId}`, {
      headers: { Authorization: `Bearer ${noAccessToken}` },
    });
    inScopeStatus = 200;
  } catch (err: any) {
    inScopeStatus = err.status || 500;
  }
  console.log(`dv_no_access accessing in-scope employee ${controlEmpId}: HTTP ${inScopeStatus} (Control Proven: 200)`);

  return results;
}

if (require.main === module) {
  setupPersonas()
    .then(() => {
      console.log('\n=== All Personas Configured and Logins Verified ===');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Fatal Error:', err);
      process.exit(1);
    });
}
