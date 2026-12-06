import { expect, request, test, type APIRequestContext } from "@playwright/test";
import { readFile } from "node:fs/promises";
import type { RequisitionSettings, SaveSettingsInput, SavedSettings, SettingItem } from "../lib/requisition-settings/types";
import { approvalConfigurationApiOrigin, statePath } from "./approval-configuration.setup";

let endpoint: string;
const evidence = "docs/evidence/approval-config";
let api: APIRequestContext;
let baseline: RequisitionSettings;
let resources: SettingItem;
let months: SettingItem;
let advice: SettingItem;
let dependent: SettingItem;

test.use({ storageState: statePath, viewport: { width: 1440, height: 1000 } });
test.setTimeout(60000);

async function readSettings(): Promise<RequisitionSettings> {
  const response = await api.get(endpoint);
  const body = await response.json();
  const settings = body.data;
  if (!response.ok() || !Array.isArray(settings?.groups) || typeof settings?.revision !== "string") {
    throw new Error(`GET /requisition/settings returned HTTP ${response.status()} with ${JSON.stringify(body)}`);
  }
  return settings;
}

async function updateSettings(input: SaveSettingsInput): Promise<SavedSettings> {
  const response = await api.put(endpoint, { data: input });
  const body = await response.json();
  expect(response.ok(), `PUT /requisition/settings returned HTTP ${response.status()}`).toBe(true);
  return body.data;
}

function alternate(item: SettingItem, current = Number(item.value)) {
  const step = item.step ?? 1;
  return item.max != null && current + step > item.max ? current - step : current + step;
}

test.beforeAll(async () => {
  endpoint = `${approvalConfigurationApiOrigin()}/requisition/settings`;
  const state = JSON.parse(await readFile(statePath, "utf8"));
  const token = state.cookies.find(({ name }: { name: string }) => name === "oms_access_token").value;
  api = await request.newContext({ extraHTTPHeaders: { Authorization: `Bearer ${token}` }, timeout: 15000 });
  baseline = await readSettings();
  expect(baseline.canManage).toBe(true);
  const items = baseline.groups.flatMap((group) => group.items);
  resources = items.find((item) => item.key === "max_resources")!;
  months = items.find((item) => item.key === "max_months")!;
  advice = items.find((item) => item.key === "advice_enabled")!;
  dependent = items.find((item) => item.dependsOn?.key === advice.key)!;
  for (const item of [resources, months, advice, dependent]) expect(item).toBeDefined();
});

test.afterAll(async () => { await api?.dispose(); });

async function restore() {
  const current = await readSettings();
  const byKey = new Map(current.groups.flatMap((group) => group.items.map((item) => [item.key, item.value] as const)));
  const changes = [resources, months].filter((item) => byKey.get(item.key) !== item.value)
    .map(({ key, value }) => ({ key, value }));
  if (changes.length) {
    await updateSettings({ revision: current.revision, reason: "ZZ_E2E test: restore", changes });
  }
}

test("F-1 / F-2: validates settings, saves two edits and shows the history batch", async ({ page }) => {
  await page.goto("/app/settings/requisitions");
  try {
    for (const group of baseline.groups) {
      await expect(page.getByRole("heading", { name: group.name, exact: true })).toBeVisible();
    }
    const adviceSwitch = page.getByRole("switch", { name: advice.label, exact: true });
    if (advice.value === true) await adviceSwitch.click();
    await expect(page.getByLabel(dependent.label, { exact: true })).toBeDisabled();
    if (advice.value === true) await adviceSwitch.click();

    const resourcesInput = page.getByRole("spinbutton", { name: resources.label, exact: true });
    const monthsInput = page.getByRole("spinbutton", { name: months.label, exact: true });
    const review = page.getByRole("button", { name: "Review changes", exact: true });
    await resourcesInput.fill(String(resources.max! + 1));
    await monthsInput.fill(String(alternate(months)));
    await expect(page.getByText(`Maximum ${resources.max}.`, { exact: true })).toBeVisible();
    await expect(review).toBeDisabled();
    await expect(page.getByText("2 unsaved changes", { exact: true })).toBeVisible();
    await page.screenshot({ path: `${evidence}/settings-two-changes-one-error.png` });

    await resourcesInput.fill(String(alternate(resources)));
    await review.click();
    const dialog = page.getByRole("dialog", { name: "Save 2 changes" });
    await expect(dialog.getByRole("columnheader", { name: "Now", exact: true })).toBeVisible();
    await expect(dialog.getByRole("columnheader", { name: "New", exact: true })).toBeVisible();
    for (const item of [resources, months]) {
      const row = dialog.getByRole("row").filter({ hasText: item.label });
      await expect(row.getByRole("cell", { name: String(item.value), exact: true })).toBeVisible();
      await expect(row.getByRole("cell", { name: String(alternate(item)), exact: true })).toBeVisible();
    }
    const reason = `ZZ_E2E test: settings save ${Date.now()}`;
    await dialog.getByRole("textbox", { name: /Why are you making this change/ }).fill(reason);
    await page.screenshot({ path: `${evidence}/settings-review-dialog.png` });
    await dialog.getByRole("button", { name: "Save 2 changes", exact: true }).click();
    await expect(page.getByText("Settings saved.", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "View history" }).click();
    const history = page.getByRole("dialog", { name: "Settings history" });
    await expect(history.getByText(reason, { exact: true })).toBeVisible();
    await expect(history.getByText(`${months.label}: ${months.value} → ${alternate(months)}`, { exact: true })).toBeVisible();
  } finally {
    await restore();
  }
});

test("F-3: rebases unsaved edits when server settings change", async ({ page }) => {
  await page.goto("/app/settings/requisitions");
  try {
    const input = page.getByRole("spinbutton", { name: resources.label, exact: true });
    const edit = alternate(resources);
    await input.fill(String(edit));
    const current = await readSettings();
    await updateSettings({
      revision: current.revision,
      reason: "ZZ_E2E test: concurrent settings update",
      changes: [{ key: months.key, value: alternate(months) }],
    });
    await page.getByRole("button", { name: "Review changes" }).click();
    const dialog = page.getByRole("dialog", { name: "Save 1 change" });
    await dialog.getByRole("textbox", { name: /Why are you making this change/ }).fill("ZZ_E2E test: stale settings");
    const refreshed = page.waitForResponse((response) => response.url().endsWith("/api/requisition/settings")
      && response.request().method() === "GET" && response.ok());
    await dialog.getByRole("button", { name: "Save 1 change" }).click();
    await refreshed;
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Someone saved settings while you were editing. Your changes are kept; check them against the new values.")).toBeVisible();
    await expect(input).toHaveValue(String(edit));
    await expect(page.getByRole("spinbutton", { name: months.label, exact: true })).toHaveValue(String(alternate(months)));
  } finally {
    await restore();
  }
});
