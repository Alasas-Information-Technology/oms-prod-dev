import { expect, request, test, type APIRequestContext } from "@playwright/test";
import { existsSync } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { orgLiveTypesApiOrigin, orgLiveTypesStatePath } from "./org-live-unit-types.setup";
import type { ApprovalStep, Catalog, ProcessDetail, ProcessSummary, SavedDraft } from "../lib/approval-config/types";

const systemChromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const RUN_TAG = Date.now().toString(36).toUpperCase().slice(-5);
const DEPT_UNDER_VP_CODE = `ZZ_E2E_${RUN_TAG}_D1`;
const DEPT_TARGET_CODE = `ZZ_E2E_${RUN_TAG}_D2`;
const SECTION_CODE = `ZZ_E2E_${RUN_TAG}_S1`;
const SANDBOX_CODE = "ZZ_E2E_SANDBOX";
const EVIDENCE_DIR = path.resolve("docs/evidence");

interface OrgUnitRow {
  orgUnitId: string;
  orgCode: string;
  orgName: string;
  parentId?: string | null;
}

interface OrgTypeRow {
  unitTypeId: string;
  orgUnitCode: string;
}

type OrgListPayload = OrgUnitRow[] | { data?: OrgUnitRow[] };

let api: APIRequestContext;
const VP_UNIT_CODE = "DAFZA_VP_OPS";
const TARGET_DEPT_NAME = `ZZ_E2E ${RUN_TAG} Target Dept`;
let sandboxProcessId = "";

test.describe.configure({ mode: "serial" });
test.use({
  storageState: orgLiveTypesStatePath,
  viewport: { width: 390, height: 844 },
  ...(existsSync(systemChromePath) ? { launchOptions: { executablePath: systemChromePath } } : {}),
});
test.setTimeout(60000);

async function apiData<T>(resPromise: Promise<import("@playwright/test").APIResponse>): Promise<T> {
  const res = await resPromise;
  const body = await res.json().catch(() => ({}));
  if (!res.ok()) {
    throw new Error(`${res.url()} HTTP ${res.status()}: ${JSON.stringify(body)}`);
  }
  return (body.data ?? body) as T;
}

async function cleanupByParentChildren(parentId: string) {
  if (!parentId) return;
  const children = await apiData<OrgUnitRow[]>(api.get(`organization/units/${parentId}/children`)).catch(
    () => [] as OrgUnitRow[],
  );
  for (const child of Array.isArray(children) ? children : []) {
    if (String(child.orgCode || "").startsWith(`ZZ_E2E_${RUN_TAG}`)) {
      await cleanupByParentChildren(child.orgUnitId);
      await api.delete(`organization/units/${child.orgUnitId}`).catch(() => {});
    }
  }
}

async function cleanupTestUnits() {
  const unitsRes = await apiData<OrgListPayload>(
    api.get("organization/units", { params: { search: `ZZ_E2E_${RUN_TAG}`, pageSize: 50 } }),
  );
  const items: OrgUnitRow[] = Array.isArray(unitsRes) ? unitsRes : (unitsRes?.data ?? []);
  for (const u of items) {
    if (String(u.orgCode || "").startsWith(`ZZ_E2E_${RUN_TAG}`)) {
      await cleanupByParentChildren(u.orgUnitId);
      await api.delete(`organization/units/${u.orgUnitId}`).catch(() => {});
    }
  }
}

async function discardSandboxDraft() {
  if (!sandboxProcessId) return;
  const detail = await apiData<ProcessDetail>(api.get(`approval/config/processes/${sandboxProcessId}`));
  if (detail.draft) {
    await api.delete(`approval/config/processes/${sandboxProcessId}/draft`, {
      params: { revision: detail.draft.revision },
    });
  }
}

test.beforeAll(async () => {
  const state = JSON.parse(await readFile(orgLiveTypesStatePath, "utf8"));
  const token = state.cookies.find((c: { name: string }) => c.name === "oms_access_token").value;
  api = await request.newContext({
    baseURL: `${orgLiveTypesApiOrigin()}/`,
    extraHTTPHeaders: { Authorization: `Bearer ${token}` },
    timeout: 45000,
  });

  await mkdir(EVIDENCE_DIR, { recursive: true });
  await cleanupTestUnits();

  // Look up active unit types and existing parent units (DAFZA_VP_OPS and DAFZ)
  const types = await apiData<OrgTypeRow[]>(api.get("organization/unit-types"));
  const deptType = types.find((t) => String(t.orgUnitCode).toUpperCase() === "DEPARTMENT");
  if (!deptType) throw new Error("DEPARTMENT unit type missing from API.");

  const vpSearch = await apiData<OrgListPayload>(
    api.get("organization/units", { params: { search: VP_UNIT_CODE, pageSize: 10 } }),
  );
  const vpItems: OrgUnitRow[] = Array.isArray(vpSearch) ? vpSearch : (vpSearch?.data ?? []);
  const vpUnit = vpItems.find((u) => u.orgCode === VP_UNIT_CODE);
  if (!vpUnit) throw new Error(`VP Office ${VP_UNIT_CODE} not found.`);

  const parentDafzId = vpUnit.parentId;
  if (!parentDafzId) throw new Error("DAFZ BU_SECTOR parent unit not found.");

  // Create second department under DAFZ as move target
  await apiData<OrgUnitRow>(
    api.post("organization/units", {
      data: {
        unitTypeId: deptType.unitTypeId,
        parentId: parentDafzId,
        orgCode: DEPT_TARGET_CODE,
        orgName: TARGET_DEPT_NAME,
        isActive: true,
      },
    }),
  );

  // Ensure ZZ_E2E_SANDBOX approval process exists with a draft for level picker inspection
  const processes = await apiData<ProcessSummary[]>(api.get("approval/config/processes"));
  const sandbox = processes.find((p) => p.code === SANDBOX_CODE);
  if (!sandbox) {
    const createdProc = await apiData<ProcessDetail>(
      api.post("approval/config/processes", {
        data: { code: SANDBOX_CODE, name: "ZZ_E2E Approval sandbox", subjectType: "REQUISITION_LINE" },
      }),
    );
    sandboxProcessId = createdProc.process.processId;
  } else {
    sandboxProcessId = sandbox.processId;
  }
  await discardSandboxDraft();
  const procDetail = await apiData<ProcessDetail>(api.get(`approval/config/processes/${sandboxProcessId}`));
  const withDraft = procDetail.draft
    ? procDetail
    : await apiData<ProcessDetail>(
        api.post(`approval/config/processes/${sandboxProcessId}/draft`, {
          data: { fromVersionNo: procDetail.live?.versionNo ?? null },
        }),
      );
  if (!withDraft.draft) throw new Error("Failed to open approval designer draft.");

  const catalog = await apiData<Catalog>(
    api.get("approval/config/catalog", { params: { subjectType: procDetail.process.subjectType } }),
  );
  const step: ApprovalStep = {
    stepKey: "SECTION_HEAD",
    name: "Section Head",
    stageNo: 1,
    kind: "APPROVAL",
    mode: "SINGLE",
    quorumCount: null,
    resolver: { type: "ORG_HEAD", params: { level: "SECTION" } },
    condition: null,
    allowedActions: catalog.actions.filter((a) => a.requiredForApproval).map((a) => a.code),
    slaHours: 48,
    onTimeout: "REMIND",
    onUnresolved: "BLOCK",
    fallback: null,
  };
  await apiData<SavedDraft>(
    api.put(`approval/config/processes/${sandboxProcessId}/draft`, {
      data: {
        revision: withDraft.draft.revision,
        definition: { ...withDraft.draft.definition, steps: [step] },
      },
    }),
  );
});

test.afterAll(async () => {
  await cleanupTestUnits();
  await discardSandboxDraft().catch(() => {});
  await api?.dispose();
});

test("Add department under VP Office, add section under it, and move section between two departments", async ({
  page,
}) => {
  await page.goto("/app/administration/master-data/organization?view=grouped");
  await expect(page.getByRole("heading", { name: "Organization", exact: true })).toBeVisible();

  // Check zero horizontal scroll at 390 px
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasOverflow).toBe(false);

  // Unit type filter dropdown comes from live API (includes VP Office)
  await page.getByRole("combobox", { name: "Unit type" }).click();
  await expect(page.getByRole("option", { name: "VP Office" })).toBeVisible();
  await page.keyboard.press("Escape");

  // 1. Add Department under VP Office (DAFZA_VP_OPS)
  await page.getByRole("button", { name: "Add unit" }).click();
  await page.getByRole("button", { name: "Inside an existing department" }).click();
  await page.getByRole("combobox").filter({ hasText: "Search and pick parent department..." }).click();
  await page.getByPlaceholder("Search unit by code or name...").fill(VP_UNIT_CODE);
  await page.getByRole("button", { name: new RegExp(VP_UNIT_CODE) }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByRole("heading", { name: "What kind of unit is this?" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Department", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByPlaceholder("e.g. Information Technology").fill("ZZ_E2E OR2 Dept Under VP");
  await page.getByPlaceholder("e.g. IT").fill(DEPT_UNDER_VP_CODE);
  await expect(page.getByText("Code is available")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();

  const createDeptResp = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().includes("/organization/units"),
  );
  await page.getByRole("button", { name: "Skip & Add Department" }).click();
  expect((await createDeptResp).ok()).toBe(true);

  // 2. Detail drawer opens for the new Department; verify dynamic "Sections" tab and add Section under it
  const dialogOrDrawerTab = page.getByRole("tab", { name: /Sections/i });
  await expect(dialogOrDrawerTab).toBeVisible();
  await dialogOrDrawerTab.click();
  await page.getByRole("button", { name: "Add Section" }).click();

  // Wizard opens inside DetailView with initialParent = new Department & targetTypeId = Section
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Section", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByPlaceholder("e.g. Information Technology").fill("ZZ_E2E OR2 Sec Move");
  await page.getByPlaceholder("e.g. IT").fill(SECTION_CODE);
  await expect(page.getByText("Code is available")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();

  const createSecResp = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().includes("/organization/units"),
  );
  await page.getByRole("button", { name: "Skip & Add Section" }).click();
  expect((await createSecResp).ok()).toBe(true);

  // Close the detail drawer to return to Grouped View
  await page.keyboard.press("Escape");

  // Filter Grouped View to the newly added Section and capture 390 px screenshot 1
  const searchInput = page.getByLabel("Search organization directory");
  await expect(searchInput).toBeVisible();
  await searchInput.fill(SECTION_CODE);
  await expect(page.getByRole("button", { name: "ZZ_E2E OR2 Sec Move", exact: true })).toBeVisible();
  await expect(page.getByText("Part of ZZ_E2E OR2 Dept Under VP")).toBeVisible();
  await page.screenshot({ path: path.join(EVIDENCE_DIR, "org-or2-390.png") });

  // 3. Move the Section from ZZ_E2E OR2 Dept Under VP to ZZ_E2E OR2 Target Dept
  await page.getByRole("button", { name: "Actions for ZZ_E2E OR2 Sec Move" }).click();
  await page.getByRole("menuitem", { name: "Move unit", exact: true }).click();

  await page.getByRole("combobox").filter({ hasText: "Search and pick target parent..." }).click();
  await page.getByPlaceholder("Search unit by code or name...").fill(DEPT_TARGET_CODE);
  await page.getByRole("button", { name: new RegExp(DEPT_TARGET_CODE) }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  const moveResp = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().includes("/move"),
  );
  await page.getByRole("button", { name: /Move Section/i }).click();
  expect((await moveResp).ok()).toBe(true);

  await expect(page.getByText(`Part of ${TARGET_DEPT_NAME}`)).toBeVisible();
});

test("Approval designer level picker lists VP Office at 390 px", async ({ page }) => {
  await page.goto(`/app/settings/approvals/${sandboxProcessId}?step=SECTION_HEAD`);
  await expect(page.getByRole("combobox", { name: "at level" })).toBeVisible();

  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasOverflow).toBe(false);

  await page.getByRole("combobox", { name: "at level" }).click();
  for (const levelName of [
    "Chairman",
    "Executive Chairman",
    "BU / Sector",
    "VP Office",
    "Department",
    "Section",
  ]) {
    await expect(page.getByRole("option", { name: levelName, exact: true })).toBeVisible();
  }
  await page.screenshot({ path: path.join(EVIDENCE_DIR, "approval-levels-390.png") });
});
