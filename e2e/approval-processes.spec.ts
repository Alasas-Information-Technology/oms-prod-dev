import { expect, request, test, type APIRequestContext, type APIResponse } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { approvalConfigurationApiOrigin, statePath } from "./approval-configuration.setup";
import type { Catalog, ProcessDetail, ProcessSummary, SavedDraft } from "../lib/approval-config/types";

const route = "/app/settings/approvals";
const evidence = "docs/evidence/approval-config";
const sandboxCode = "ZZ_E2E_SANDBOX";
let sandbox: ProcessDetail;
let api: APIRequestContext;

test.use({ storageState: statePath, viewport: { width: 1440, height: 1000 } });
test.setTimeout(60000);

async function dataFrom<T>(response: APIResponse): Promise<T> {
  const body = await response.json();
  const error = body.error ?? body;
  if (!response.ok()) {
    const url = new URL(response.url());
    throw new Error(`${url.pathname}${url.search} returned HTTP ${response.status()}: ${JSON.stringify({
      code: error.code,
      message: error.message,
    })}`);
  }
  expect(body.data).toBeDefined();
  return body.data;
}

async function discard(detail: ProcessDetail) {
  if (!detail.draft) return;
  const response = await api.delete(`processes/${detail.process.processId}/draft`, { params: { revision: detail.draft.revision } });
  if (response.status() !== 204) await dataFrom(response);
}

test.beforeAll(async () => {
  const state = JSON.parse(await readFile(statePath, "utf8"));
  const token = state.cookies.find(({ name }: { name: string }) => name === "oms_access_token").value;
  api = await request.newContext({
    baseURL: `${approvalConfigurationApiOrigin()}/approval/config/`,
    extraHTTPHeaders: { Authorization: `Bearer ${token}` },
    timeout: 15000,
  });
  const processes = await dataFrom<ProcessSummary[]>(await api.get("processes"));
  const existing = processes.find(({ code }) => code === sandboxCode);
  sandbox = existing
    ? await dataFrom<ProcessDetail>(await api.get(`processes/${existing.processId}`))
    : await dataFrom<ProcessDetail>(await api.post("processes", {
      data: { code: sandboxCode, name: "ZZ_E2E Approval sandbox", subjectType: "REQUISITION_LINE" },
    }));
  const processPath = `processes/${sandbox.process.processId}`;
  await discard(sandbox);
  sandbox = await dataFrom<ProcessDetail>(await api.get(processPath));
  if (!sandbox.live) {
    try {
      sandbox = await dataFrom<ProcessDetail>(await api.post(`${processPath}/draft`, { data: { fromVersionNo: null } }));
      if (!sandbox.draft) throw new Error("The sandbox has no draft to seed.");
      const catalog = await dataFrom<Catalog>(await api.get("catalog", { params: { subjectType: sandbox.process.subjectType } }));
      const fact = catalog.fields.find((field) => field.path === "budgetShortfallMinor");
      const resolver = catalog.resolverTypes.find((item) => item.type === "DIRECT_MANAGER" && item.params.length === 0);
      if (!fact || !resolver) throw new Error("The sandbox needs the shortfall fact and direct manager resolver.");
      const saved = await dataFrom<SavedDraft>(await api.put(`${processPath}/draft`, { data: {
        revision: sandbox.draft.revision,
        definition: {
          ...sandbox.draft.definition,
          steps: [{
            stepKey: "FINANCE", name: "Finance", stageNo: 1, kind: "APPROVAL", mode: "SINGLE",
            quorumCount: null, resolver: { type: resolver.type, params: {} },
            condition: { all: [{ field: fact.path, op: "gt", value: 0 }] },
            allowedActions: catalog.actions.filter((action) => action.requiredForApproval).map((action) => action.code),
            slaHours: null, onTimeout: "NONE", onUnresolved: "BLOCK", fallback: null,
          }],
        },
      } }));
      await dataFrom(await api.post(`${processPath}/draft/publish`, { data: {
        revision: saved.revision, changeNote: "ZZ_E2E test: initialise the approval sandbox",
      } }));
    } finally {
      sandbox = await dataFrom<ProcessDetail>(await api.get(processPath));
      await discard(sandbox);
    }
  }
  expect(sandbox.live).toBeTruthy();
});

test.afterAll(async () => { await api?.dispose(); });

test("F-4: requisition route pills show Finance as conditional", async ({ page, request: web }) => {
  const processPath = `processes/${sandbox.process.processId}`;
  const editorPath = `${route}/${sandbox.process.processId}`;
  const finance = sandbox.live?.definition.steps.find((step) => step.name === "Finance" && step.condition != null);
  try {
    expect(finance, "The sandbox live route needs a conditional Finance step.").toBeDefined();
    expect((await web.get(editorPath, { maxRedirects: 0 })).status()).toBe(200);
    await page.goto(route);
    const entry = page.getByRole("link", { name: sandbox.process.name, exact: true });
    const row = page.getByRole("row").filter({ has: entry });
    const pills = row.getByRole("list", { name: "Route" }).getByRole("listitem");
    await expect(pills).toHaveCount(sandbox.live!.definition.steps.length);
    await expect(row.getByText("Finance", { exact: false })).toHaveCSS("border-top-style", "dashed");
    await page.screenshot({ path: `${evidence}/approval-process-list.png` });
    await entry.click();
    await expect(page.getByRole("heading", { name: sandbox.process.name, exact: true })).toBeVisible();
    const step = page.getByRole("button", { name: /^Finance/ });
    await step.click();
    await expect(step).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(new RegExp(`[?&]step=${finance!.stepKey}(?:&|$)`));
    await expect(page.getByRole("heading", { name: "Finance", exact: true })).toBeVisible();
    await page.screenshot({ path: `${evidence}/approval-process-read-only-finance.png` });
  } finally {
    await discard(await dataFrom<ProcessDetail>(await api.get(processPath)));
  }
});
