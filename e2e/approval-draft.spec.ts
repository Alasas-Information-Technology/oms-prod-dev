import { expect, request, test, type APIRequestContext, type APIResponse } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { approvalConfigurationApiOrigin, statePath } from "./approval-configuration.setup";
import type { ApprovalStep, Catalog, ProcessDetail, ProcessSummary, SavedDraft } from "../lib/approval-config/types";

const sandboxCode = "ZZ_E2E_SANDBOX";
let api: APIRequestContext;
let id = "";
let route = "";
let catalog: Catalog;

test.use({ storageState: statePath, viewport: { width: 1440, height: 1000 } });
test.setTimeout(60000);

async function read<T>(response: APIResponse): Promise<T> {
  const body = await response.json();
  if (!response.ok()) {
    const url = new URL(response.url());
    const error = body.error ?? body;
    throw new Error(`${url.pathname} returned HTTP ${response.status()}: ${JSON.stringify({ code: error.code, message: error.message })}`);
  }
  expect(body.data).toBeDefined();
  return body.data;
}

const detail = async () => read<ProcessDetail>(await api.get(`processes/${id}`));

async function discard() {
  if (!id) return;
  const { draft } = await detail();
  if (!draft) return;
  const response = await api.delete(`processes/${id}/draft`, { params: { revision: draft.revision } });
  if (response.status() !== 204) await read(response);
}

test.beforeAll(async ({ request: web }) => {
  const state = JSON.parse(await readFile(statePath, "utf8"));
  const token = state.cookies.find(({ name }: { name: string }) => name === "oms_access_token").value;
  api = await request.newContext({
    baseURL: `${approvalConfigurationApiOrigin()}/approval/config/`,
    extraHTTPHeaders: { Authorization: `Bearer ${token}` },
    timeout: 15000,
  });
  const processes = await read<ProcessSummary[]>(await api.get("processes"));
  const existing = processes.find(({ code }) => code === sandboxCode);
  if (existing) id = existing.processId;
  else {
    const created = await read<ProcessDetail>(await api.post("processes", {
      data: { code: sandboxCode, name: "ZZ_E2E Approval sandbox", subjectType: "REQUISITION_LINE" },
    }));
    id = created.process.processId;
  }
  const process = await detail();
  catalog = await read<Catalog>(await api.get("catalog", { params: { subjectType: process.process.subjectType } }));
  if (!process.live) {
    try {
      const source = process.draft ? process : await read<ProcessDetail>(await api.post(`processes/${id}/draft`, { data: { fromVersionNo: null } }));
      if (!source.draft) throw new Error("The sandbox has no draft to seed.");
      const resolver = catalog.resolverTypes.find((item) => item.type === "DIRECT_MANAGER" && item.params.length === 0);
      if (!resolver) throw new Error("The sandbox requires the direct manager resolver.");
      const step: ApprovalStep = {
        stepKey: "HR", name: "HR", stageNo: 1, kind: "APPROVAL", mode: "SINGLE", quorumCount: null,
        resolver: { type: resolver.type, params: {} }, condition: null,
        allowedActions: catalog.actions.filter((action) => action.requiredForApproval).map((action) => action.code),
        slaHours: 48, onTimeout: "REMIND", onUnresolved: "BLOCK", fallback: null,
      };
      const saved = await read<SavedDraft>(await api.put(`processes/${id}/draft`, { data: {
        revision: source.draft.revision, definition: { ...source.draft.definition, steps: [step] },
      } }));
      await read(await api.post(`processes/${id}/draft/publish`, { data: { revision: saved.revision, changeNote: "ZZ_E2E test: initialise the approval sandbox" } }));
    } finally {
      await discard();
    }
  }
  route = `/app/settings/approvals/${id}`;
  expect((await web.get(route, { maxRedirects: 0 })).status()).toBe(200);
});

test.afterAll(async () => { await api?.dispose(); });

test("F-5: edit route starts a draft and autosaves a time-limit change across reload", async ({ page }) => {
  await discard();
  try {
    const baseline = await detail();
    const steps = baseline.live?.definition.steps ?? [];
    const step = steps.find(({ stepKey }) => stepKey === "HR") ?? steps.find(({ kind }) => kind === "APPROVAL");
    if (!step) throw new Error("The sandbox route needs an approval step.");
    const hours = step.slaHours === 72 ? 48 : 72;
    await page.goto(`${route}?step=${step.stepKey}`);
    await page.getByRole("button", { name: "Edit route", exact: true }).click();
    await expect(page.getByText("Editing a draft", { exact: true })).toBeVisible();
    const input = page.getByRole("spinbutton", { name: "Time limit hours", exact: true });
    const saved = page.waitForResponse((response) => response.request().method() === "PUT" &&
      response.url().includes("/api/approval/config/processes/") && response.url().endsWith("/draft"));
    await input.fill(String(hours));
    expect((await saved).status()).toBe(200);
    await expect(page.getByRole("status").filter({ hasText: "Draft saved" })).toBeVisible();
    await page.reload();
    await expect(input).toHaveValue(String(hours));
  } finally {
    await discard();
  }
});

test("F-6: add a conditional step and show the server sentence on the rail", async ({ page }) => {
  await discard();
  try {
    const fact = catalog.fields.find(({ path }) => path === "budgetShortfallMinor");
    const resolver = catalog.resolverTypes.find(({ params }) => params.length === 0);
    const comparison = catalog.operators.MONEY?.find(({ op }) => op === "gt");
    if (!fact || !resolver || !comparison) throw new Error("The sandbox catalog needs a shortfall field and a parameterless resolver.");
    await page.goto(route);
    await page.getByRole("button", { name: "Edit route", exact: true }).click();
    await page.getByRole("button", { name: "+ Add a step here", exact: true }).first().click();
    const name = "Finance";
    await page.getByRole("textbox", { name: "Step name", exact: true }).fill(name);
    await page.getByRole("combobox", { name: "Kind of approver", exact: true }).click();
    await page.getByRole("option", { name: resolver.label, exact: true }).click();
    await page.getByText("Only when…", { exact: true }).click();
    await page.getByRole("combobox", { name: "Fact for rule 1", exact: true }).click();
    await page.getByRole("option", { name: fact.label, exact: true }).click();
    await page.getByRole("combobox", { name: "Comparison for rule 1", exact: true }).click();
    await page.getByRole("option", { name: comparison.label, exact: true }).click();
    await page.getByRole("spinbutton", { name: "Value in AED", exact: true }).fill("12.34");
    await expect(page.getByRole("status").filter({ hasText: "Draft saved" })).toBeVisible();
    const persisted = (await detail()).draft;
    const key = new URL(page.url()).searchParams.get("step") ?? "";
    expect(persisted?.definition.steps.find(({ stepKey }) => stepKey === key)?.condition)
      .toEqual({ all: [{ field: fact.path, op: "gt", value: 1234 }] });
    const sentence = persisted?.texts.steps[key]?.condition;
    expect(sentence).toBeTruthy();
    await expect(page.getByText(`In words: ${sentence}`, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { pressed: true, name: /^Finance/ })).toHaveCSS("border-top-style", "dashed");
    await page.screenshot({ path: "docs/evidence/approval-config/draft-finance-condition.png" });
    await page.getByRole("button", { name: "Move", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Move Finance to:" })).toBeVisible();
    await page.screenshot({ path: "docs/evidence/approval-config/draft-move-dialog.png" });
  } finally {
    await discard();
  }
});
