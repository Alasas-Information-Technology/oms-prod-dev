/**
 * Verification Script: RBAC-Filtered Navigation vs Part 2.2 Role Table
 */

import { getFilteredNavGroups, NavUserContext } from "../lib/navigation/internal-nav";
import { PERSONA_AUTH_MAP } from "../src/lib/demo-data/persona-auth";

interface TestCase {
  roleName: string;
  context: NavUserContext;
  expectedItems: string[];
  expectedRequisitionSubItems?: string[];
}

const testCases: TestCase[] = [
  {
    roleName: "Department Requestor",
    context: {
      userId: "usr-mariam",
      roles: PERSONA_AUTH_MAP["usr-mariam"].roles,
      permissions: PERSONA_AUTH_MAP["usr-mariam"].permissions,
      scopes: PERSONA_AUTH_MAP["usr-mariam"].scopes,
      isSystemAdmin: false,
    },
    expectedItems: ["Dashboard", "Leave", "Requisitions"],
    expectedRequisitionSubItems: ["My Requests"],
  },
  {
    roleName: "Line Manager",
    context: {
      userId: "usr-omar",
      roles: PERSONA_AUTH_MAP["usr-omar"].roles,
      permissions: PERSONA_AUTH_MAP["usr-omar"].permissions,
      scopes: PERSONA_AUTH_MAP["usr-omar"].scopes,
      isSystemAdmin: false,
    },
    expectedItems: ["Dashboard", "Leave", "Requisitions", "Workforce"],
    expectedRequisitionSubItems: ["All Requests", "My Requests", "Approvals"],
  },
  {
    roleName: "Section Head",
    context: {
      userId: "usr-fatima",
      roles: PERSONA_AUTH_MAP["usr-fatima"].roles,
      permissions: PERSONA_AUTH_MAP["usr-fatima"].permissions,
      scopes: PERSONA_AUTH_MAP["usr-fatima"].scopes,
      isSystemAdmin: false,
    },
    expectedItems: ["Dashboard", "Leave", "Requisitions", "Workforce"],
    expectedRequisitionSubItems: ["All Requests", "My Requests", "Approvals"],
  },
  {
    roleName: "HOD",
    context: {
      userId: "usr-khalid",
      roles: PERSONA_AUTH_MAP["usr-khalid"].roles,
      permissions: PERSONA_AUTH_MAP["usr-khalid"].permissions,
      scopes: PERSONA_AUTH_MAP["usr-khalid"].scopes,
      isSystemAdmin: false,
    },
    expectedItems: ["Dashboard", "Leave", "Requisitions", "Budget", "Candidates", "Workforce", "Reports"],
    expectedRequisitionSubItems: ["All Requests", "Approvals"],
  },
  {
    roleName: "HR Specialist",
    context: {
      userId: "usr-aisha",
      roles: PERSONA_AUTH_MAP["usr-aisha"].roles,
      permissions: PERSONA_AUTH_MAP["usr-aisha"].permissions,
      scopes: PERSONA_AUTH_MAP["usr-aisha"].scopes,
      isSystemAdmin: false,
    },
    expectedItems: ["Dashboard", "Leave", "Requisitions", "Candidates", "Workforce", "Reports"],
    expectedRequisitionSubItems: ["All Requests", "Approvals", "HR Review"],
  },
  {
    roleName: "Finance Manager",
    context: {
      userId: "usr-rashid-m",
      roles: PERSONA_AUTH_MAP["usr-rashid-m"].roles,
      permissions: PERSONA_AUTH_MAP["usr-rashid-m"].permissions,
      scopes: PERSONA_AUTH_MAP["usr-rashid-m"].scopes,
      isSystemAdmin: false,
    },
    expectedItems: ["Dashboard", "Leave", "Requisitions", "Budget", "Reports"],
    expectedRequisitionSubItems: ["All Requests", "Approvals"],
  },
  {
    roleName: "Procurement Officer",
    context: {
      userId: "usr-salma",
      roles: PERSONA_AUTH_MAP["usr-salma"].roles,
      permissions: PERSONA_AUTH_MAP["usr-salma"].permissions,
      scopes: PERSONA_AUTH_MAP["usr-salma"].scopes,
      isSystemAdmin: false,
    },
    expectedItems: ["Dashboard", "Leave", "Requisitions", "Candidates", "Vendors", "Reports"],
    expectedRequisitionSubItems: ["All Requests", "Approvals"],
  },
  {
    roleName: "Main Interviewer",
    context: {
      userId: "usr-noura",
      roles: PERSONA_AUTH_MAP["usr-noura"].roles,
      permissions: PERSONA_AUTH_MAP["usr-noura"].permissions,
      scopes: PERSONA_AUTH_MAP["usr-noura"].scopes,
      isSystemAdmin: false,
    },
    expectedItems: ["Dashboard", "Leave", "Requisitions", "Candidates"],
    expectedRequisitionSubItems: ["My Requests"],
  },
  {
    roleName: "System Administrator",
    context: {
      userId: "usr-admin",
      roles: PERSONA_AUTH_MAP["usr-admin"].roles,
      permissions: PERSONA_AUTH_MAP["usr-admin"].permissions,
      scopes: PERSONA_AUTH_MAP["usr-admin"].scopes,
      isSystemAdmin: true,
    },
    expectedItems: ["Dashboard", "Leave", "Administration"],
  },
  {
    roleName: "Super Administrator (Admin User)",
    context: {
      userId: "1053433E-F36B-1410-85ED-009A959FB122",
      username: "admin",
      roles: ["SUPER_ADMIN", "SYSTEM_ADMIN"],
      permissions: ["*"],
      scopes: [{ scopeCode: "GLOBAL" }],
      isSuperAdmin: true,
      isSystemAdmin: false,
    },
    expectedItems: [
      "Dashboard",
      "Leave",
      "Requisitions",
      "Budget",
      "Candidates",
      "Workforce",
      "Vendors",
      "Reports",
      "Administration",
    ],
    expectedRequisitionSubItems: ["All Requests", "My Requests", "Approvals", "HR Review"],
  },
];

console.log("================================================================================");
console.log("RUNNING RBAC NAVIGATION VERIFICATION ACROSS ALL 9 ROLES");
console.log("================================================================================");

let allPassed = true;

for (const tc of testCases) {
  const groups = getFilteredNavGroups(tc.context);
  const actualItems: string[] = [];
  let actualReqSubItems: string[] | null = null;

  for (const g of groups) {
    for (const item of g.items) {
      actualItems.push(item.title);
      if (item.title === "Requisitions" && item.items) {
        actualReqSubItems = item.items.map((s) => s.title);
      }
    }
  }

  const sortedExpected = [...tc.expectedItems].sort();
  const sortedActual = [...actualItems].sort();

  const isMatch =
    sortedExpected.length === sortedActual.length &&
    sortedExpected.every((val, idx) => val === sortedActual[idx]);

  let subItemsMatch = true;
  if (tc.expectedRequisitionSubItems) {
    const expSub = [...tc.expectedRequisitionSubItems].sort();
    const actSub = actualReqSubItems ? [...actualReqSubItems].sort() : [];
    subItemsMatch =
      expSub.length === actSub.length &&
      expSub.every((val, idx) => val === actSub[idx]);
  }

  if (isMatch && subItemsMatch) {
    console.log(`[PASS] ${tc.roleName.padEnd(24)} -> [${actualItems.join(", ")}]`);
    if (actualReqSubItems) {
      console.log(`       Requisitions subitems: [${actualReqSubItems.join(", ")}]`);
    }
    if (tc.roleName === "System Administrator") {
      const adminGroup = groups.find((g) => g.groupLabel === "Administration");
      const adminSubItems = adminGroup?.items[0]?.items?.map((s) => s.title) || [];
      console.log(`       Administration subitems: [${adminSubItems.join(", ")}]`);
    }
  } else {
    allPassed = false;
    console.error(`[FAIL] ${tc.roleName}`);
    if (!isMatch) {
      console.error(`       Expected Items: [${tc.expectedItems.join(", ")}]`);
      console.error(`       Actual Items:   [${actualItems.join(", ")}]`);
    }
    if (!subItemsMatch) {
      console.error(`       Expected Req Subitems: [${tc.expectedRequisitionSubItems?.join(", ")}]`);
      console.error(`       Actual Req Subitems:   [${actualReqSubItems?.join(", ")}]`);
    }
  }
}

console.log("================================================================================");
if (allPassed) {
  console.log("ALL 9 ROLES MATCH CONSOLIDATED REQUISITIONS SPECIFICATIONS 100%!");
} else {
  console.error("SOME ROLES FAILED VERIFICATION!");
  process.exit(1);
}
