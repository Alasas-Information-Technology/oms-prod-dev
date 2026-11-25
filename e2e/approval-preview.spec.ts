import { expect, request, test, type APIRequestContext, type APIResponse } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { approvalConfigurationApiOrigin, statePath } from "./approval-configuration.setup";
import type { ApprovalStep, Catalog, PreviewInput, ProcessDetail, ProcessSummary, SavedDraft } from "../lib/approval-config/types";

let api: APIRequestContext;
let id = "";
let route = "";
let financeName = "";
let factLabel = "";

test.use({ storageState: statePath, viewport: { width: 1440, height: 1000 } });
test.setTimeout(60000);

async function read<T>(response: APIResponse): Promise<T> {
  const body = await response.json();
  if (!response.ok()) {
    const error = body.error ?? body;
    throw new Error(`${new URL(response.url()).pathname} returned HTTP ${response.status()}: ${JSON.stringify({
      code: error.code, message: error.message,
    })}`);
  }
  expect(body.data).toBeDefined();
  return body.data;
}

async function discard() {
  if (!id) return;
  const { draft } = await read<ProcessDetail>(await api.get(`processes/${id}`));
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
  try {
    const processes = await read<ProcessSummary[]>(await api.get("processes"));
    const sandbox = processes.find(({ code }) => code === "ZZ_E2E_SANDBOX");
    if (sandbox) id = sandbox.processId;
    else {
      const created = await read<ProcessDetail>(await api.post("processes", {
        data: { code: "ZZ_E2E_SANDBOX", name: "ZZ_E2E Approval sandbox", subjectType: "REQUISITION_LINE" },
      }));
      id = created.process.processId;
    }
    await discard();
    const process = await read<ProcessDetail>(await api.get(`processes/${id}`));
    const catalog = await read<Catalog>(await api.get("catalog", { params: { subjectType: process.process.subjectType } }));
    const fact = catalog.fields.find(({ path }) => path === "budgetShortfallMinor");
    if (!fact) throw new Error("The sandbox catalog needs the budget shortfall fact.");
    factLabel = fact.label;

    const finance = process.live?.definition.steps.find(({ name }) => name === "Finance");
    const stageNo = finance?.stageNo ?? Math.max(0, ...(process.live?.definition.steps.map((step) => step.stageNo) ?? [])) + 1;
    const fixture: ApprovalStep = {
      stepKey: finance?.stepKey ?? "ZZ_E2E_FINANCE", stageNo, name: finance?.name ?? "Finance", kind: "APPROVAL",
      mode: "SINGLE", quorumCount: null, resolver: { type: "ORG_FUNCTION_HEAD", params: { function: "FIN", within: "ORGANIZATION" } },
      condition: { all: [{ field: fact.path, op: "gt", value: 0 }] },
      allowedActions: catalog.actions.filter((action) => action.requiredForApproval).map((action) => action.code),
      slaHours: null, onTimeout: "NONE", onUnresolved: "BLOCK", fallback: null,
    };
    financeName = fixture.name;

    async function prepareDraft(): Promise<SavedDraft> {
      const editable = await read<ProcessDetail>(await api.post(`processes/${id}/draft`, { data: { fromVersionNo: null } }));
      const draft = editable.draft;
      if (!draft) throw new Error("The sandbox has no draft.");
      const steps = draft.definition.steps.some((step) => step.stepKey === fixture.stepKey)
        ? draft.definition.steps.map((step) => step.stepKey === fixture.stepKey ? fixture : step)
        : [...draft.definition.steps, fixture];
      return read<SavedDraft>(await api.put(`processes/${id}/draft`, { data: {
        revision: draft.revision,
        definition: { ...draft.definition, steps, settings: { ...draft.definition.settings, skipSelf: false, skipDuplicates: false } },
      } }));
    }

    const draft = await prepareDraft();
    if (!process.live) {
      await read(await api.post(`processes/${id}/draft/publish`, { data: { revision: draft.revision, changeNote: "ZZ_E2E test: initialise the approval sandbox" } }));
      await prepareDraft();
    }
    route = `/app/settings/approvals/${id}?step=${fixture.stepKey}`;
    expect((await web.get(route, { maxRedirects: 0 })).status()).toBe(200);
  } catch (error) {
    await discard();
    throw error;
  }
});

test.afterAll(async () => { await api?.dispose(); });

test("F-6: preview asks Finance for a shortfall and skips it at zero", async ({ page }) => {
  try {
    await page.goto(route);
    const panel = page.getByRole("complementary", { name: "Test this route" });
    await panel.getByRole("radio", { name: "Describe one" }).click();
    const input = panel.getByRole("spinbutton", { name: factLabel, exact: true });
    const run = panel.getByRole("button", { name: "Run test", exact: true });
    const finance = panel.getByRole("region", { name: "Test result" }).getByRole("listitem").filter({ hasText: financeName });

    for (const [value, minor, expected] of [
      ["37000", 3700000, /^Asks [1-9]/],
      ["0", 0, /^Skipped$/],
    ] as const) {
      await input.fill(value);
      const response = page.waitForResponse((item) => item.request().method() === "POST" && item.url().endsWith("/draft/preview"));
      await run.click();
      const result = await response;
      const payload = result.request().postDataJSON() as PreviewInput;
      expect(payload.definition?.steps.some(({ name }) => name === financeName)).toBe(true);
      expect(payload.sample.kind === "CONTEXT" && payload.sample.context.budgetShortfallMinor).toBe(minor);
      expect(result.status()).toBe(200);
      await expect(finance.getByText(expected)).toBeVisible();
      if (minor !== 0) await page.screenshot({ path: "docs/evidence/approval-config/route-test-result.png" });
    }
  } finally {
    await discard();
  }
});
