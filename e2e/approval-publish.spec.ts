import { expect, request, test, type APIRequestContext, type APIResponse } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { approvalConfigurationApiOrigin, statePath } from "./approval-configuration.setup";
import type { ApprovalStep, Catalog, ProcessDetail, ProcessSummary, SavedDraft } from "../lib/approval-config/types";

let api: APIRequestContext;
let id = "";
const list = "/app/settings/approvals";

test.use({ storageState: statePath, viewport: { width: 1440, height: 1000 } });
test.setTimeout(60000);

async function read<T>(response: APIResponse): Promise<T> {
  const body = await response.json();
  if (!response.ok()) {
    const error = body.error ?? body;
    throw new Error(`${new URL(response.url()).pathname} returned HTTP ${response.status()}: ${JSON.stringify({ code: error.code, message: error.message })}`);
  }
  return body.data;
}

const detail = async () => read<ProcessDetail>(await api.get(`processes/${id}`));
const startDraft = async () => read<ProcessDetail>(await api.post(`processes/${id}/draft`, { data: { fromVersionNo: null } }));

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
  api = await request.newContext({ baseURL: `${approvalConfigurationApiOrigin()}/approval/config/`,
    extraHTTPHeaders: { Authorization: `Bearer ${token}` }, timeout: 15000 });
  const processes = await read<ProcessSummary[]>(await api.get("processes"));
  const sandbox = processes.find(({ code }) => code === "ZZ_E2E_SANDBOX");
  id = sandbox?.processId ?? (await read<ProcessDetail>(await api.post("processes", {
    data: { code: "ZZ_E2E_SANDBOX", name: "ZZ_E2E Approval sandbox", subjectType: "REQUISITION_LINE" },
  }))).process.processId;
  await discard();
  if (!(await detail()).live) {
    try {
      const { process, draft } = await startDraft();
      if (!draft) throw new Error("The sandbox draft is missing.");
      const catalog = await read<Catalog>(await api.get("catalog", { params: { subjectType: process.subjectType } }));
      const step: ApprovalStep = {
        name: "ZZ_E2E Review", stepKey: "ZZ_E2E_REVIEW", stageNo: 1, kind: "APPROVAL", mode: "SINGLE", quorumCount: null,
        resolver: { type: "DIRECT_MANAGER", params: {} }, condition: null,
        allowedActions: catalog.actions.filter(({ requiredForApproval }) => requiredForApproval).map(({ code }) => code),
        slaHours: null, onTimeout: "NONE", onUnresolved: "BLOCK", fallback: null,
      };
      const saved = await read<SavedDraft>(await api.put(`processes/${id}/draft`, { data: {
        revision: draft.revision, definition: { ...draft.definition, steps: [step] },
      } }));
      await read(await api.post(`processes/${id}/draft/publish`, { data: {
        revision: saved.revision, changeNote: "ZZ_E2E test: initialise the approval sandbox",
      } }));
    } finally { await discard(); }
  }
  for (const route of [list, `${list}/${id}`]) expect((await web.get(route, { maxRedirects: 0 })).status()).toBe(200);
});
test.afterAll(async () => { await api?.dispose(); });

test("F-7: publish a reviewed draft and see the new version on History and the list", async ({ page }) => {
  await discard();
  try {
    const { draft, live, process } = await startDraft();
    if (!draft || !live || !draft.definition.steps.length) throw new Error("The sandbox needs a live approval route.");
    const version = live.versionNo + 1;
    const first = draft.definition.steps[0];
    const name = first.name === "ZZ_E2E changed step" ? "ZZ_E2E review step" : "ZZ_E2E changed step";
    await read<SavedDraft>(await api.put(`processes/${id}/draft`, { data: {
      revision: draft.revision, definition: { ...draft.definition, steps: [{ ...first, name }, ...draft.definition.steps.slice(1)] },
    } }));
    await page.goto(`${list}/${id}`);
    await page.getByRole("button", { name: /^Review and publish \(/ }).click();
    const dialog = page.getByRole("dialog", { name: `Publish version ${version}` });
    await expect(dialog.getByRole("heading", { name: "What changes" })).toBeVisible();
    await expect(dialog.getByText("Changed", { exact: true })).toBeVisible();
    await dialog.getByRole("textbox", { name: /Why are you making this change/ }).fill("ZZ_E2E test: publish review");
    await page.screenshot({ path: "docs/evidence/approval-config/review-and-publish.png" });
    await dialog.getByRole("button", { name: `Publish version ${version}`, exact: true }).click();
    await expect(page.getByText(`Version ${version} published.`, { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "History" }).click();
    await expect(page.getByRole("cell", { name: `Version ${version}`, exact: true })).toBeVisible();
    await page.goto(list);
    await expect(page.getByRole("row").filter({ has: page.getByRole("link", { name: process.name, exact: true }) }).getByText("No draft", { exact: true })).toBeVisible();
  } finally { await discard(); }
});

test("F-8: compare and restore a historical version into a draft, then discard", async ({ page }) => {
  await discard();
  try {
    await page.goto(`${list}/${id}?tab=history`);
    const rows = page.getByRole("row").filter({ has: page.getByRole("button", { name: "Restore into a draft" }) });
    const old = rows.last();
    const versionLabel = await old.getByRole("cell").first().innerText();
    await old.getByRole("button", { name: "Compare with live" }).click();
    const compare = page.getByRole("dialog", { name: "Compare versions" });
    await expect(compare.getByRole("combobox", { name: "From version" })).toContainText(versionLabel);
    await expect(compare.getByRole("combobox", { name: "To version" })).toBeVisible();
    await expect(compare.getByText("Loading changes…")).toBeHidden();
    await page.screenshot({ path: "docs/evidence/approval-config/history-compare.png" });
    await page.keyboard.press("Escape");
    await old.getByRole("button", { name: "Restore into a draft" }).click();
    const restore = page.getByRole("dialog", { name: new RegExp(`Start a draft from ${versionLabel}`, "i") });
    await restore.getByRole("button", { name: "Restore into a draft", exact: true }).click();
    await expect(page.getByText("Editing a draft", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Discard draft", exact: true }).click();
    await page.getByRole("alertdialog", { name: "Discard the draft?" }).getByRole("button", { name: "Discard draft", exact: true }).click();
    await expect(page.getByRole("button", { name: "Edit route", exact: true })).toBeVisible();
  } finally { await discard(); }
});
